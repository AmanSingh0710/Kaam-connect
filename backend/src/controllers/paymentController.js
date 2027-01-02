const crypto = require('crypto');
const mongoose = require('mongoose');
const { getRazorpay } = require('../config/razorpay');

const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const WalletTopup = require('../models/WalletTopup');
const { creditCapturedWalletTopup } = require('../services/walletTopupService');

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

function sendError(res, status, message) {
  return res.status(status).json({
    success: false,
    message,
  });
}

exports.createOrder = async (req, res) => {
  let claimedBookingId = null;

  try {
    const { bookingId } = req.body;
    const customerId = req.user._id;

    if (
      typeof bookingId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(bookingId)
    ) {
      return sendError(res, 400, 'Invalid booking ID');
    }

    if (!KEY_ID || !KEY_SECRET) {
      return sendError(res, 500, 'Payment configuration unavailable');
    }

    let razorpay;
    try {
      razorpay = getRazorpay();
    } catch {
      return sendError(res, 500, 'Payment configuration unavailable');
    }

    const booking = await Booking.findOne({
      _id: bookingId,
      customerId,
    });

    if (!booking) {
      return sendError(res, 404, 'Booking not found');
    }

    if (booking.bookingStatus !== 'confirmed') {
      return sendError(res, 400, 'Booking is not confirmed');
    }

    if (
      booking.commissionStatus !== 'charged' ||
      booking.commissionPayer !== 'customer'
    ) {
      return sendError(res, 400, 'Customer commission must be paid first');
    }

    if (booking.paymentStatus === 'paid_online') {
      return sendError(res, 409, 'Booking is already paid');
    }

    // Reuse an existing active Razorpay order.
    const existingPayment = await Payment.findOne({
      bookingId: booking._id,
      customerId,
      status: { $in: ['created', 'authorized'] },
    });

    if (existingPayment) {
      return res.json({
        success: true,
        orderId: existingPayment.razorpayOrderId,
        amount: existingPayment.totalAmount,
        currency: existingPayment.currency,
        keyId: KEY_ID,
      });
    }

    // A previous order may still be under reconciliation.
    if (booking.paymentStatus === 'payment_pending') {
      return sendError(
        res,
        409,
        'Payment is being processed. Please retry shortly.'
      );
    }

    // Claim this booking so simultaneous requests cannot create multiple active payment orders.
    const claimedBooking = await Booking.findOneAndUpdate(
      {
        _id: booking._id,
        customerId,
        bookingStatus: 'confirmed',
        commissionStatus: 'charged',
        paymentStatus: 'unpaid',
      },
      {
        $set: {
          paymentStatus: 'payment_pending',
        },
      },
      { returnDocument: 'after' }
    );

    if (!claimedBooking) {
      return sendError(
        res,
        409,
        'Payment already initiated. Please refresh.'
      );
    }

    claimedBookingId = claimedBooking._id;

    // All amounts in the database are INR; Razorpay expects paise, and commission is not included here.
    const workerAmount = Math.round(claimedBooking.estimatedTotal * 100);

    if (!Number.isSafeInteger(workerAmount) || workerAmount <= 0) {
      throw new Error('Invalid worker service charge');
    }

    const order = await razorpay.orders.create({
      amount: workerAmount,
      currency: 'INR',
      receipt: `booking_${claimedBooking._id}`,
      notes: {
        bookingId: String(claimedBooking._id),
        customerId: String(customerId),
        paymentPurpose: 'worker_service_charge',
      },
    });

    if (order.amount !== workerAmount || order.currency !== 'INR') {
      throw new Error('Razorpay order amount mismatch');
    }

    await Payment.create({
      bookingId: claimedBooking._id,
      customerId,
      labourId: claimedBooking.labourId,
      razorpayOrderId: order.id,
      workerAmount,
      platformFee: 0,
      totalAmount: workerAmount,
      currency: 'INR',
      status: 'created',
    });

    return res.status(201).json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: KEY_ID,
    });
  } catch (error) {
    console.error('Create Razorpay order failed:', error.name);

    // Release the booking lock if order creation failed.
    if (claimedBookingId) {
      try {
        await Booking.updateOne(
          {
            _id: claimedBookingId,
            paymentStatus: 'payment_pending',
          },
          {
            $set: {
              paymentStatus: 'unpaid',
            },
          }
        );
      } catch (releaseError) {
        console.error('Payment lock release failed:', releaseError.name);
      }
    }

    return sendError(res, 500, 'Unable to create payment order');
  }
};

exports.verifyPayment = async (req, res) => {
  let session;

  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      typeof razorpay_order_id !== 'string' ||
      !razorpay_order_id ||
      razorpay_order_id.length > 128 ||
      typeof razorpay_payment_id !== 'string' ||
      !razorpay_payment_id ||
      razorpay_payment_id.length > 128 ||
      typeof razorpay_signature !== 'string'
    ) {
      return sendError(res, 400, 'Payment details are incomplete');
    }

    if (!KEY_SECRET) {
      return sendError(res, 500, 'Payment configuration unavailable');
    }

    let razorpay;
    try {
      razorpay = getRazorpay();
    } catch {
      return sendError(res, 500, 'Payment configuration unavailable');
    }

    const payment = await Payment.findOne({
      razorpayOrderId: razorpay_order_id,
      customerId: req.user._id,
    });

    if (!payment) {
      return sendError(res, 404, 'Payment order not found');
    }

    if (payment.status === 'captured') {
      if (payment.razorpayPaymentId === razorpay_payment_id) {
        return res.json({
          success: true,
          message: 'Payment already verified',
          paymentStatus: 'paid_online',
        });
      }

      return sendError(res, 409, 'Order already paid');
    }

    const expectedSignature = crypto
      .createHmac('sha256', KEY_SECRET)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest();

    if (!/^[a-fA-F0-9]{64}$/.test(razorpay_signature)) {
      return sendError(res, 400, 'Invalid payment signature');
    }

    const receivedSignature = Buffer.from(razorpay_signature, 'hex');

    if (
      expectedSignature.length !== receivedSignature.length ||
      !crypto.timingSafeEqual(expectedSignature, receivedSignature)
    ) {
      return sendError(res, 400, 'Invalid payment signature');
    }

    // Never trust the mobile application's success callback alone.
    const razorpayPayment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      razorpayPayment.order_id !== razorpay_order_id ||
      razorpayPayment.status !== 'captured' ||
      razorpayPayment.amount !== payment.totalAmount ||
      razorpayPayment.currency !== 'INR'
    ) {
      return sendError(
        res,
        400,
        'Payment is not captured or amount mismatch'
      );
    }

    session = await mongoose.startSession();
    session.startTransaction();

    // Update payment inside the same database transaction.
    const updatedPayment = await Payment.findOneAndUpdate(
      {
        _id: payment._id,
        status: { $in: ['created', 'authorized'] },
      },
      {
        $set: {
          razorpayPaymentId: razorpay_payment_id,
          status: 'captured',
          verifiedAt: new Date(),
        },
      },
      {
        returnDocument: 'after',
        session,
      }
    );

    if (!updatedPayment) {
      throw new Error('Payment was modified concurrently');
    }

    const updatedBooking = await Booking.findOneAndUpdate(
      {
        _id: payment.bookingId,
        customerId: req.user._id,
        bookingStatus: 'confirmed',
        commissionStatus: 'charged',
        paymentStatus: 'payment_pending',
      },
      {
        $set: {
          paymentStatus: 'paid_online',
        },
      },
      {
        returnDocument: 'after',
        session,
      }
    );

    if (!updatedBooking) {
      throw new Error('Booking payment status could not be updated');
    }

    await session.commitTransaction();

    return res.json({
      success: true,
      message: 'Payment verified successfully',
      bookingId: updatedBooking._id,
      paymentStatus: 'paid_online',
    });
  } catch (error) {
    if (session && session.inTransaction()) {
      await session.abortTransaction();
    }

    console.error('Verify Razorpay payment failed:', error.name);

    return sendError(
      res,
      500,
      'Payment verification pending. Please check payment status.'
    );
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


exports.handleWebhook = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret || !signature || !Buffer.isBuffer(req.body)) {
      return res.status(400).json({ success: false });
    }

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.body)
      .digest();

    if (!/^[a-fA-F0-9]{64}$/.test(signature)) {
      return res.status(400).json({ success: false });
    }

    const received = Buffer.from(signature, 'hex');

    if (
      expected.length !== received.length ||
      !crypto.timingSafeEqual(expected, received)
    ) {
      return res.status(400).json({ success: false });
    }

    const event = JSON.parse(req.body.toString('utf8'));

    const entity =
      event.payload?.payment?.entity;

    if (!entity) {
      return res.json({ success: true });
    }

    if (
      !['payment.captured', 'payment.failed'].includes(event.event)
    ) {
      return res.json({ success: true });
    }

    const walletTopup = await WalletTopup.findOne({
      razorpayOrderId: entity.order_id,
    });

    if (walletTopup) {
      if (entity.currency !== 'INR' || entity.amount !== walletTopup.amountPaise) {
        console.error('Razorpay wallet webhook amount mismatch:', entity.id);
        return res.status(400).json({ success: false });
      }

      if (event.event === 'payment.captured') {
        await creditCapturedWalletTopup(walletTopup, entity);
      } else {
        await WalletTopup.updateOne(
          { _id: walletTopup._id, status: { $in: ['created', 'authorized'] } },
          { $set: { status: 'failed' } }
        );
      }

      return res.json({ success: true });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: entity.order_id,
    });

    if (!payment) {
      return res.json({ success: true });
    }

    if (entity.currency !== 'INR' || entity.amount !== payment.totalAmount) {
      console.error('Razorpay webhook amount mismatch:', entity.id);
      return res.status(400).json({ success: false });
    }

    session.startTransaction();

    if (event.event === 'payment.captured') {
      if (
        payment.status === 'captured' &&
        payment.razorpayPaymentId === entity.id
      ) {
        await session.commitTransaction();
        return res.json({ success: true });
      }

      const updatedPayment = await Payment.findOneAndUpdate(
        {
          _id: payment._id,
          status: { $in: ['created', 'authorized', 'failed'] },
        },
        {
          $set: {
            status: 'captured',
            razorpayPaymentId: entity.id,
            verifiedAt: new Date(),
          },
        },
        { returnDocument: 'after', session }
      );

      if (!updatedPayment) {
        throw new Error('Webhook payment update conflict');
      }

      const updatedBooking = await Booking.findOneAndUpdate(
        {
          _id: payment.bookingId,
          bookingStatus: 'confirmed',
          commissionStatus: 'charged',
          paymentStatus: 'payment_pending',
        },
        {
          $set: {
            paymentStatus: 'paid_online',
          },
        },
        { returnDocument: 'after', session }
      );

      if (!updatedBooking) {
        throw new Error('Webhook booking update conflict');
      }
    }

    if (event.event === 'payment.failed') {
      const updatedPayment = await Payment.findOneAndUpdate(
        {
          _id: payment._id,
          status: { $in: ['created', 'authorized'] },
        },
        {
          $set: {
            status: 'failed',
          },
        },
        { returnDocument: 'after', session }
      );

      if (updatedPayment) {
        await Booking.updateOne(
          {
            _id: payment.bookingId,
            paymentStatus: 'payment_pending',
          },
          {
            $set: {
              paymentStatus: 'unpaid',
            },
          },
          { session }
        );
      }
    }

    await session.commitTransaction();

    return res.json({ success: true });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }

    console.error('Razorpay webhook failed:', error.name);

    return res.status(500).json({ success: false });
  } finally {
    await session.endSession();
  }
};
