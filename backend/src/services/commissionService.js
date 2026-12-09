const mongoose = require('mongoose');
const crypto = require('crypto');
const Booking = require('../models/Booking');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const PlatformSettings = require('../models/PlatformSettings');

const COMMISSION_FEE_INR = 10;

async function getCommissionConfig() {
  let settings = await PlatformSettings.findOne({ singletonKey: 'GLOBAL' }).lean();
  if (!settings) {
    settings = await PlatformSettings.create({ singletonKey: 'GLOBAL' });
  }
  return settings;
}

/**
 * Atomically accepts a pending booking and deducts ₹10 commission exactly once.
 * Uses MongoDB session transaction + booking.commissionStatus guard + unique idempotencyKey.
 */
async function confirmBookingWithCommission({ bookingId, labourId, idempotencyKey }) {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const settings = await getCommissionConfig();
    const feeInr = settings.commissionAmountInr ?? COMMISSION_FEE_INR;
    const payerRole = settings.commissionPayer || 'labour';

    const booking = await Booking.findOne({ _id: bookingId, labourId }).session(session);
    if (!booking) {
      const err = new Error('Booking not found for this worker');
      err.statusCode = 404;
      throw err;
    }

    // Idempotent replay check: if already confirmed & charged with same key, return safely without double debit
    if (booking.commissionStatus === 'charged' && booking.bookingStatus === 'confirmed') {
      await session.commitTransaction();
      session.endSession();
      const existingTx = await Transaction.findById(booking.commissionTransactionId).lean();
      return { booking, transaction: existingTx, idempotentReplay: true };
    }

    if (booking.bookingStatus !== 'pending') {
      const err = new Error(`Booking cannot be accepted in '${booking.bookingStatus}' status`);
      err.statusCode = 409;
      throw err;
    }

    const payerUserId = payerRole === 'customer' ? booking.customerId : booking.labourId;
    const effectiveKey = idempotencyKey || `comm_${booking._id.toString()}`;

    // Atomic conditional wallet debit: ensures balance >= feeInr so balance never goes negative silently
    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId: payerUserId, balance: { $gte: feeInr } },
      { $inc: { balance: -feeInr, totalCommissionDebited: feeInr } },
      { new: true, session }
    );

    if (!updatedWallet) {
      const wallet = await Wallet.findOne({ userId: payerUserId }).session(session);
      const currentBalance = wallet ? wallet.balance : 0;
      const err = new Error(
        `Insufficient wallet balance (₹${currentBalance}). Please add at least ₹${feeInr} to confirm this booking.`
      );
      err.statusCode = 402;
      err.code = 'INSUFFICIENT_WALLET_BALANCE';
      throw err;
    }

    const referenceId = `KC-COMM-${crypto.randomBytes(6).toString('hex').toUpperCase()}`;

    const [transaction] = await Transaction.create(
      [
        {
          userId: payerUserId,
          bookingId: booking._id,
          transactionType: 'booking_commission',
          amount: -feeInr,
          balanceAfter: updatedWallet.balance,
          referenceId,
          idempotencyKey: effectiveKey,
          description: `₹${feeInr} platform fee for confirmed booking #${booking._id.toString().slice(-6)}`,
          paymentMethod: 'wallet',
          status: 'completed',
        },
      ],
      { session }
    );

    const updatedBooking = await Booking.findOneAndUpdate(
      { _id: booking._id, bookingStatus: 'pending', commissionStatus: 'not_applicable' },
      {
        $set: {
          bookingStatus: 'confirmed',
          commissionStatus: 'charged',
          platformFeeInr: feeInr,
          commissionPayer: payerRole,
          commissionTransactionId: transaction._id,
          commissionIdempotencyKey: effectiveKey,
          canCall: true,
        },
      },
      { new: true, session }
    );

    if (!updatedBooking) {
      const err = new Error('Concurrent modification detected while confirming booking');
      err.statusCode = 409;
      throw err;
    }

    await session.commitTransaction();
    session.endSession();
    return { booking: updatedBooking, transaction, wallet: updatedWallet, idempotentReplay: false };
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    throw err;
  }
}

async function refundCommissionForBooking({ bookingId, reason }) {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const booking = await Booking.findById(bookingId).session(session);
    if (!booking || booking.commissionStatus !== 'charged') {
      const err = new Error('No charged commission eligible for refund on this booking');
      err.statusCode = 400;
      throw err;
    }

    const payerUserId = booking.commissionPayer === 'customer' ? booking.customerId : booking.labourId;
    const fee = booking.platformFeeInr || COMMISSION_FEE_INR;

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId: payerUserId },
      { $inc: { balance: fee, totalCredited: fee } },
      { new: true, upsert: true, session }
    );

    const [refundTx] = await Transaction.create(
      [
        {
          userId: payerUserId,
          bookingId: booking._id,
          transactionType: 'commission_refund',
          amount: fee,
          balanceAfter: updatedWallet.balance,
          referenceId: `KC-REF-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
          idempotencyKey: `refund_${booking._id.toString()}`,
          description: reason || `Refund of ₹${fee} commission for booking #${booking._id.toString().slice(-6)}`,
          paymentMethod: 'admin',
          status: 'completed',
        },
      ],
      { session }
    );

    booking.commissionStatus = 'refunded';
    await booking.save({ session });

    await session.commitTransaction();
    session.endSession();
    return { booking, refundTransaction: refundTx, wallet: updatedWallet };
  } catch (err) {
    await session.abortTransaction();
    session.endSession();
    throw err;
  }
}

module.exports = { confirmBookingWithCommission, refundCommissionForBooking, getCommissionConfig };
