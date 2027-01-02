const crypto = require('crypto');
const { getRazorpay } = require('../config/razorpay');
const WalletTopup = require('../models/WalletTopup');
const { creditCapturedWalletTopup } = require('../services/walletTopupService');

function sendError(res, status, message, code) {
  return res.status(status).json({
    success: false,
    message,
    ...(code ? { code } : {}),
  });
}

function signatureMatches(orderId, paymentId, signature, secret) {
  if (typeof signature !== 'string' || !/^[a-fA-F0-9]{64}$/.test(signature)) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest();
  const received = Buffer.from(signature, 'hex');

  return expected.length === received.length &&
    crypto.timingSafeEqual(expected, received);
}

async function createOrder(req, res, next) {
  let topup;
  try {
    const { amount, paymentMethod = 'upi' } = req.body;
    const idempotencyKey = req.headers['x-idempotency-key'];

    if (!Number.isSafeInteger(amount) || amount < 10 || amount > 10000) {
      return sendError(res, 400, 'Top-up amount must be a whole number between ₹10 and ₹10,000');
    }
    if (!['upi', 'card'].includes(paymentMethod)) {
      return sendError(res, 400, 'Unsupported wallet payment method');
    }
    if (
      typeof idempotencyKey !== 'string' ||
      !/^[A-Za-z0-9_-]{12,64}$/.test(idempotencyKey)
    ) {
      return sendError(res, 400, 'A valid X-Idempotency-Key header is required');
    }

    const existing = await WalletTopup.findOne({ idempotencyKey });
    if (existing) {
      if (existing.userId.toString() !== req.user._id.toString()) {
        return sendError(res, 409, 'Idempotency key has already been used');
      }
      if (existing.amountInr !== amount || existing.paymentMethod !== paymentMethod) {
        return sendError(res, 409, 'Idempotency key was already used for a different top-up');
      }
      if (existing.status === 'captured') {
        return res.json({
          success: true,
          orderId: existing.razorpayOrderId,
          amount: existing.amountPaise,
          currency: existing.currency,
          keyId: process.env.RAZORPAY_KEY_ID,
          topupStatus: existing.status,
        });
      }
      if (existing.status !== 'created' && existing.status !== 'authorized') {
        return sendError(
          res,
          409,
          'Top-up order is not available for reuse',
          'TOPUP_ORDER_NOT_REUSABLE'
        );
      }
      return res.json({
        success: true,
        orderId: existing.razorpayOrderId,
        amount: existing.amountPaise,
        currency: existing.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        topupStatus: existing.status,
      });
    }

    topup = await WalletTopup.create({
      userId: req.user._id,
      amountInr: amount,
      amountPaise: amount * 100,
      paymentMethod,
      idempotencyKey,
      status: 'creating',
    });

    const razorpay = getRazorpay();
    const order = await razorpay.orders.create({
      amount: topup.amountPaise,
      currency: 'INR',
      receipt: `wallet_${topup._id}`,
      notes: {
        userId: String(req.user._id),
        walletTopupId: String(topup._id),
        paymentPurpose: 'wallet_topup',
      },
    });

    if (
      typeof order.id !== 'string' ||
      order.amount !== topup.amountPaise ||
      order.currency !== 'INR'
    ) {
      throw new Error('Razorpay wallet order did not match the requested amount');
    }

    const savedTopup = await WalletTopup.findOneAndUpdate(
      { _id: topup._id, status: 'creating' },
      {
        $set: {
          razorpayOrderId: order.id,
          status: 'created',
        },
      },
      { returnDocument: 'after' }
    );

    if (!savedTopup) {
      throw new Error('Wallet top-up order could not be saved');
    }

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      topupStatus: savedTopup.status,
    });
  } catch (error) {
    if (topup) {
      await WalletTopup.updateOne(
        { _id: topup._id, status: 'creating' },
        { $set: { status: 'failed' } }
      ).catch(updateError => {
        console.error('Wallet top-up order cleanup failed:', updateError.name);
      });
    }

    if (error.code === 11000) {
      return sendError(res, 409, 'Top-up request is already being processed');
    }

    console.error('Create wallet top-up order failed:', error.name);
    return next(error);
  }
}

async function verifyPayment(req, res, next) {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body;

    if (
      typeof orderId !== 'string' || !orderId || orderId.length > 128 ||
      typeof paymentId !== 'string' || !paymentId || paymentId.length > 128 ||
      typeof signature !== 'string'
    ) {
      return sendError(res, 400, 'Payment details are incomplete');
    }

    const topup = await WalletTopup.findOne({
      razorpayOrderId: orderId,
      userId: req.user._id,
    });

    if (!topup) {
      return sendError(res, 404, 'Wallet top-up order not found');
    }

    if (topup.status === 'captured' && topup.razorpayPaymentId === paymentId) {
      return res.json({ success: true, topupStatus: 'captured' });
    }
    if (topup.status === 'captured') {
      return sendError(res, 409, 'Wallet top-up order was already captured');
    }

    const secret = process.env.RAZORPAY_KEY_SECRET;
    if (!secret) {
      return sendError(res, 500, 'Payment configuration unavailable');
    }
    if (!signatureMatches(orderId, paymentId, signature, secret)) {
      return sendError(res, 400, 'Invalid payment signature');
    }

    const razorpayPayment = await getRazorpay().payments.fetch(paymentId);
    if (
      razorpayPayment.order_id !== orderId ||
      razorpayPayment.amount !== topup.amountPaise ||
      razorpayPayment.currency !== 'INR'
    ) {
      return sendError(res, 400, 'Payment order or amount mismatch');
    }

    if (razorpayPayment.status === 'failed') {
      await WalletTopup.updateOne(
        { _id: topup._id, status: { $in: ['created', 'authorized'] } },
        { $set: { status: 'failed' } }
      );
      return sendError(res, 402, 'Wallet top-up payment failed', 'PAYMENT_FAILED');
    }

    if (razorpayPayment.status !== 'captured') {
      await WalletTopup.updateOne(
        { _id: topup._id, status: 'created' },
        { $set: { status: 'authorized' } }
      );
      return res.status(202).json({
        success: false,
        topupStatus: 'pending',
        message: 'Payment is being processed. Wallet balance has not been credited.',
      });
    }

    const result = await creditCapturedWalletTopup(topup, razorpayPayment);
    return res.json({
      success: true,
      topupStatus: 'captured',
      idempotentReplay: result.idempotentReplay,
    });
  } catch (error) {
    if (error.statusCode) {
      return sendError(res, error.statusCode, error.message);
    }
    console.error('Verify wallet top-up failed:', error.name);
    return next(error);
  }
}

module.exports = {
  createOrder,
  verifyPayment,
  signatureMatches,
};
