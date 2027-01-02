const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const WalletTopup = require('../models/WalletTopup');
const Transaction = require('../models/Transaction');

async function creditCapturedWalletTopup(topup, payment) {
  if (
    payment.order_id !== topup.razorpayOrderId ||
    payment.status !== 'captured' ||
    payment.amount !== topup.amountPaise ||
    payment.currency !== 'INR' ||
    typeof payment.id !== 'string' ||
    !payment.id
  ) {
    const error = new Error('Captured wallet payment does not match the top-up order');
    error.statusCode = 400;
    throw error;
  }

  if (topup.status === 'captured') {
    if (topup.razorpayPaymentId === payment.id) {
      return { idempotentReplay: true };
    }

    const error = new Error('Wallet top-up order was already captured by another payment');
    error.statusCode = 409;
    throw error;
  }

  const session = await mongoose.startSession();

  try {
    session.startTransaction();

    const updatedTopup = await WalletTopup.findOneAndUpdate(
      {
        _id: topup._id,
        status: { $in: ['created', 'authorized', 'failed'] },
      },
      {
        $set: {
          status: 'captured',
          razorpayPaymentId: payment.id,
          verifiedAt: new Date(),
        },
      },
      { returnDocument: 'after', session }
    );

    if (!updatedTopup) {
      const currentTopup = await WalletTopup.findById(topup._id).session(session);
      if (
        currentTopup?.status === 'captured' &&
        currentTopup.razorpayPaymentId === payment.id
      ) {
        await session.commitTransaction();
        return { idempotentReplay: true };
      }
      throw new Error('Wallet top-up was modified concurrently');
    }

    const wallet = await Wallet.findOneAndUpdate(
      { userId: updatedTopup.userId },
      {
        $inc: {
          balance: updatedTopup.amountInr,
          totalCredited: updatedTopup.amountInr,
        },
        $setOnInsert: {
          currency: 'INR',
        },
      },
      {
        returnDocument: 'after',
        upsert: true,
        session,
      }
    );

    await Transaction.create(
      [
        {
          userId: updatedTopup.userId,
          transactionType: 'wallet_topup',
          amount: updatedTopup.amountInr,
          balanceAfter: wallet.balance,
          referenceId: `KC-TOP-${updatedTopup._id}`,
          idempotencyKey: `wallet_topup_${updatedTopup._id}`,
          description: `Wallet recharge via Razorpay`,
          paymentMethod: 'razorpay',
          status: 'completed',
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return { idempotentReplay: false, wallet };
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    throw error;
  } finally {
    await session.endSession();
  }
}

module.exports = { creditCapturedWalletTopup };
