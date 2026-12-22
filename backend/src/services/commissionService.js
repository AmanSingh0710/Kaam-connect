const mongoose = require('mongoose');
const crypto = require('crypto');

const Booking = require('../models/Booking');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const PlatformSettings = require('../models/PlatformSettings');

const DEFAULT_COMMISSION_INR = 10;

async function getCommissionConfig() {
  let settings = await PlatformSettings.findOne({
    singletonKey: 'GLOBAL',
  }).lean();

  if (!settings) {
    try {
      await PlatformSettings.create({
        singletonKey: 'GLOBAL',
        commissionAmountInr: DEFAULT_COMMISSION_INR,
        commissionPayer: 'customer',
      });
    } catch (error) {
      if (error.code !== 11000) throw error;
    }

    settings = await PlatformSettings.findOne({
      singletonKey: 'GLOBAL',
    }).lean();
  }

  return settings;
}

async function confirmBookingWithCommission({ bookingId, labourId }) {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const settings = await getCommissionConfig();

    // Customer is the only commission payer in this model.
    const fee = Number(settings.commissionAmountInr ?? DEFAULT_COMMISSION_INR);

    if (!Number.isSafeInteger(fee) || fee <= 0) {
      throw new Error('Invalid platform commission configuration');
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      labourId,
    }).session(session);

    if (!booking) {
      const error = new Error('Booking not found');
      error.statusCode = 404;
      throw error;
    }

    // Idempotent replay.
    if (
      booking.bookingStatus === 'confirmed' &&
      booking.commissionStatus === 'charged'
    ) {
      const existingTransaction = await Transaction.findById(
        booking.commissionTransactionId
      ).session(session);

      await session.commitTransaction();

      return {
        booking,
        transaction: existingTransaction,
        idempotentReplay: true,
      };
    }

    if (booking.bookingStatus !== 'pending') {
      const error = new Error('Booking cannot be accepted');
      error.statusCode = 409;
      throw error;
    }

    if (booking.commissionStatus !== 'not_applicable') {
      const error = new Error('Invalid commission state');
      error.statusCode = 409;
      throw error;
    }

    const payerUserId = booking.customerId;
    const idempotencyKey = `commission_${booking._id}`;

    const updatedWallet = await Wallet.findOneAndUpdate(
      {
        userId: payerUserId,
        balance: { $gte: fee },
      },
      {
        $inc: {
          balance: -fee,
          totalCommissionDebited: fee,
        },
      },
      {
        returnDocument: 'after',
        session,
      }
    );

    if (!updatedWallet) {
      const wallet = await Wallet.findOne({
        userId: payerUserId,
      }).session(session);

      const error = new Error(
        `Insufficient customer wallet balance. Required ₹${fee}.`
      );

      error.statusCode = 402;
      error.code = 'INSUFFICIENT_WALLET_BALANCE';
      error.currentBalance = wallet?.balance || 0;

      throw error;
    }

    const referenceId = `KC-COMM-${crypto
      .randomBytes(8)
      .toString('hex')
      .toUpperCase()}`;

    const [transaction] = await Transaction.create(
      [
        {
          userId: payerUserId,
          bookingId: booking._id,
          transactionType: 'booking_commission',
          amount: -fee,
          balanceAfter: updatedWallet.balance,
          referenceId,
          idempotencyKey,
          description: `₹${fee} platform commission for booking ${booking._id}`,
          paymentMethod: 'wallet',
          status: 'completed',
        },
      ],
      { session }
    );

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        bookingStatus: 'pending',
        commissionStatus: 'not_applicable',
      },
      {
        $set: {
          bookingStatus: 'confirmed',
          commissionStatus: 'charged',
          commissionPayer: 'customer',
          platformFeeInr: fee,
          commissionTransactionId: transaction._id,
          commissionIdempotencyKey: idempotencyKey,
          canCall: true,
        },
      },
      {
        returnDocument: 'after',
        session,
      }
    );

    if (!updatedBooking) {
      throw new Error('Concurrent booking confirmation detected');
    }

    await session.commitTransaction();

    return {
      booking: updatedBooking,
      transaction,
      wallet: updatedWallet,
      idempotentReplay: false,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

async function refundCommissionForBooking({ bookingId, reason }) {
  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const booking = await Booking.findById(bookingId).session(session);

    if (!booking) {
      const error = new Error('Booking not found');
      error.statusCode = 404;
      throw error;
    }

    // Idempotent refund replay.
    if (booking.commissionStatus === 'refunded') {
      const existingRefund = await Transaction.findOne({
        bookingId: booking._id,
        transactionType: 'commission_refund',
      }).session(session);

      await session.commitTransaction();

      return {
        booking,
        refundTransaction: existingRefund,
        idempotentReplay: true,
      };
    }

    if (booking.commissionStatus !== 'charged') {
      const error = new Error('Commission is not eligible for refund');
      error.statusCode = 409;
      throw error;
    }

    const fee = Number(booking.platformFeeInr);

    if (!Number.isSafeInteger(fee) || fee <= 0) {
      throw new Error('Invalid commission refund amount');
    }

    // Change status conditionally before crediting the wallet.
    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        commissionStatus: 'charged',
      },
      {
        $set: {
          commissionStatus: 'refunded',
        },
      },
      {
        returnDocument: 'after',
        session,
      }
    );

    if (!updatedBooking) {
      throw new Error('Concurrent commission refund detected');
    }

    const payerUserId =
      booking.commissionPayer === 'customer'
        ? booking.customerId
        : booking.labourId;

    const updatedWallet = await Wallet.findOneAndUpdate(
      { userId: payerUserId },
      {
        $inc: {
          balance: fee,
          totalCredited: fee,
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        session,
      }
    );

    const [refundTransaction] = await Transaction.create(
      [
        {
          userId: payerUserId,
          bookingId: booking._id,
          transactionType: 'commission_refund',
          amount: fee,
          balanceAfter: updatedWallet.balance,
          referenceId: `KC-REF-${crypto
            .randomBytes(8)
            .toString('hex')
            .toUpperCase()}`,
          idempotencyKey: `refund_${booking._id}`,
          description: reason || `Refund of ₹${fee} commission`,
          paymentMethod: 'admin',
          status: 'completed',
        },
      ],
      { session }
    );

    await session.commitTransaction();

    return {
      booking: updatedBooking,
      refundTransaction,
      wallet: updatedWallet,
      idempotentReplay: false,
    };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  confirmBookingWithCommission,
  refundCommissionForBooking,
  getCommissionConfig,
};