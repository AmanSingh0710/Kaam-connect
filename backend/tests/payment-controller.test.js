const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const WalletTopup = require('../src/models/WalletTopup');

process.env.RAZORPAY_KEY_ID = 'rzp_test_public_key';
process.env.RAZORPAY_KEY_SECRET = 'test_private_key';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';

const razorpay = {
  orders: { create: async () => ({}) },
  payments: { fetch: async () => ({}) },
};
const razorpayConfig = require('../src/config/razorpay');
const originalGetRazorpay = razorpayConfig.getRazorpay;
razorpayConfig.getRazorpay = () => razorpay;

const paymentController = require('../src/controllers/paymentController');
const paymentRoutes = require('../src/routes/paymentRoutes');
const originalMethods = new Map();

function stub(target, name, implementation) {
  if (!originalMethods.has(`${target.modelName || 'mongoose'}.${name}`)) {
    originalMethods.set(`${target.modelName || 'mongoose'}.${name}`, {
      target,
      name,
      implementation: target[name],
    });
  }
  target[name] = implementation;
}

test.beforeEach(() => {
  stub(WalletTopup, 'findOne', async () => null);
});

test.afterEach(() => {
  for (const { target, name, implementation } of originalMethods.values()) {
    target[name] = implementation;
  }
  originalMethods.clear();
});

test.after(() => {
  razorpayConfig.getRazorpay = originalGetRazorpay;
});

function createResponse() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

function createSession() {
  let active = false;
  return {
    startTransaction() {
      active = true;
    },
    inTransaction() {
      return active;
    },
    async commitTransaction() {
      active = false;
    },
    async abortTransaction() {
      active = false;
    },
    async endSession() {},
  };
}

function testSignature(orderId, paymentId) {
  return crypto
    .createHmac('sha256', 'test_private_key')
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
}

function webhookRequest(event, entity) {
  const body = Buffer.from(JSON.stringify({
    event,
    payload: { payment: { entity } },
  }));
  return {
    body,
    headers: {
      'x-razorpay-signature': crypto
        .createHmac('sha256', 'test_webhook_secret')
        .update(body)
        .digest('hex'),
    },
  };
}

test('order uses the worker service charge in paise without charging wallet commission twice', async () => {
  const bookingId = '507f1f77bcf86cd799439013';
  const customerId = '507f1f77bcf86cd799439011';
  const booking = {
    _id: bookingId,
    customerId,
    labourId: '507f1f77bcf86cd799439012',
    bookingStatus: 'confirmed',
    commissionStatus: 'charged',
    commissionPayer: 'customer',
    paymentStatus: 'unpaid',
    estimatedTotal: 1250,
  };
  let orderOptions;
  let paymentRecord;

  stub(Booking, 'findOne', async () => booking);
  stub(Payment, 'findOne', async () => null);
  stub(Booking, 'findOneAndUpdate', async (_filter, update) => ({
    ...booking,
    paymentStatus: update.$set.paymentStatus,
  }));
  stub(razorpay.orders, 'create', async options => {
    orderOptions = options;
    return { id: 'order_test_1', amount: 125000, currency: 'INR' };
  });
  stub(Payment, 'create', async document => {
    paymentRecord = document;
  });

  const res = createResponse();
  await paymentController.createOrder(
    { body: { bookingId }, user: { _id: customerId } },
    res
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.amount, 125000);
  assert.equal(res.body.currency, 'INR');
  assert.equal(orderOptions.amount, 125000);
  assert.equal(orderOptions.currency, 'INR');
  assert.equal(paymentRecord.workerAmount, 125000);
  assert.equal(paymentRecord.platformFee, 0);
  assert.equal(paymentRecord.totalAmount, 125000);
});

test('order creation reuses an existing active Razorpay order', async () => {
  const bookingId = '507f1f77bcf86cd799439013';
  const customerId = '507f1f77bcf86cd799439011';
  stub(Booking, 'findOne', async () => ({
    _id: bookingId,
    bookingStatus: 'confirmed',
    commissionStatus: 'charged',
    commissionPayer: 'customer',
    paymentStatus: 'payment_pending',
  }));
  stub(Payment, 'findOne', async () => ({
    razorpayOrderId: 'order_existing',
    totalAmount: 125000,
    currency: 'INR',
  }));
  stub(Booking, 'findOneAndUpdate', async () => {
    assert.fail('an existing order must not create another booking claim');
  });
  stub(razorpay.orders, 'create', async () => {
    assert.fail('an existing order must be reused');
  });

  const res = createResponse();
  await paymentController.createOrder(
    { body: { bookingId }, user: { _id: customerId } },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.orderId, 'order_existing');
  assert.equal(res.body.amount, 125000);
});

test('payment endpoints reject non-customer roles', () => {
  for (const layer of paymentRoutes.stack.filter(item => item.route)) {
    const authorizeCustomer = layer.route.stack[1].handle;
    const res = createResponse();
    let nextCalled = false;

    authorizeCustomer(
      { user: { role: 'labour' } },
      res,
      () => {
        nextCalled = true;
      }
    );

    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  }
});

test('verification rejects invalid signatures before fetching or updating a payment', async () => {
  stub(Payment, 'findOne', async () => ({
    _id: 'payment-id',
    bookingId: 'booking-id',
    status: 'created',
    totalAmount: 125000,
  }));
  stub(razorpay.payments, 'fetch', async () => {
    assert.fail('invalid signature must not query Razorpay');
  });
  stub(mongoose, 'startSession', async () => {
    assert.fail('invalid signature must not start a transaction');
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: 'order_test_1',
        razorpay_payment_id: 'payment_test_1',
        razorpay_signature: 'invalid',
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.success, false);
});

test('verification is idempotent for a payment already captured for this customer', async () => {
  let fetchCount = 0;
  stub(Payment, 'findOne', async filter => {
    assert.equal(filter.customerId, '507f1f77bcf86cd799439011');
    return {
      status: 'captured',
      razorpayPaymentId: 'payment_test_1',
    };
  });
  stub(razorpay.payments, 'fetch', async () => {
    fetchCount += 1;
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: 'order_test_1',
        razorpay_payment_id: 'payment_test_1',
        razorpay_signature: 'not-needed-for-an-already-recorded-capture',
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.paymentStatus, 'paid_online');
  assert.equal(fetchCount, 0);
});

test('verification does not reveal another customer payment', async () => {
  stub(Payment, 'findOne', async filter => {
    assert.equal(filter.customerId, '507f1f77bcf86cd799439099');
    return null;
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: 'order_test_1',
        razorpay_payment_id: 'payment_test_1',
        razorpay_signature: 'a'.repeat(64),
      },
      user: { _id: '507f1f77bcf86cd799439099' },
    },
    res
  );

  assert.equal(res.statusCode, 404);
});

test('verification checks the captured amount and atomically updates payment and booking', async () => {
  const orderId = 'order_test_1';
  const paymentId = 'payment_test_1';
  const payment = {
    _id: 'payment-id',
    bookingId: '507f1f77bcf86cd799439013',
    status: 'created',
    totalAmount: 125000,
  };
  const session = createSession();
  let paymentUpdate;
  let bookingUpdate;

  stub(Payment, 'findOne', async () => payment);
  stub(razorpay.payments, 'fetch', async () => ({
    order_id: orderId,
    status: 'captured',
    amount: 125000,
    currency: 'INR',
  }));
  stub(mongoose, 'startSession', async () => session);
  stub(Payment, 'findOneAndUpdate', async (filter, update, options) => {
    paymentUpdate = { filter, update, options };
    return { ...payment, status: 'captured', razorpayPaymentId: paymentId };
  });
  stub(Booking, 'findOneAndUpdate', async (filter, update, options) => {
    bookingUpdate = { filter, update, options };
    return { _id: payment.bookingId, paymentStatus: 'paid_online' };
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: testSignature(orderId, paymentId),
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.paymentStatus, 'paid_online');
  assert.equal(paymentUpdate.update.$set.status, 'captured');
  assert.equal(bookingUpdate.update.$set.paymentStatus, 'paid_online');
  assert.equal(paymentUpdate.options.session, session);
  assert.equal(bookingUpdate.options.session, session);
});

test('verification rejects an amount mismatch', async () => {
  const orderId = 'order_test_1';
  const paymentId = 'payment_test_1';
  stub(Payment, 'findOne', async () => ({
    _id: 'payment-id',
    status: 'created',
    totalAmount: 125000,
  }));
  stub(razorpay.payments, 'fetch', async () => ({
    order_id: orderId,
    status: 'captured',
    amount: 1,
    currency: 'INR',
  }));
  stub(mongoose, 'startSession', async () => {
    assert.fail('amount mismatch must not start a transaction');
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: orderId,
        razorpay_payment_id: paymentId,
        razorpay_signature: testSignature(orderId, paymentId),
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res
  );

  assert.equal(res.statusCode, 400);
});

test('verification returns a pending result after a Razorpay network failure', async () => {
  stub(Payment, 'findOne', async () => ({
    _id: 'payment-id',
    status: 'created',
    totalAmount: 125000,
  }));
  stub(razorpay.payments, 'fetch', async () => {
    throw new Error('test network interruption');
  });
  stub(mongoose, 'startSession', async () => {
    assert.fail('network failure must not start a transaction');
  });

  const res = createResponse();
  await paymentController.verifyPayment(
    {
      body: {
        razorpay_order_id: 'order_test_1',
        razorpay_payment_id: 'payment_test_1',
        razorpay_signature: testSignature('order_test_1', 'payment_test_1'),
      },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res
  );

  assert.equal(res.statusCode, 500);
  assert.equal(res.body.message, 'Payment verification pending. Please check payment status.');
});

test('webhook rejects an invalid signature', async () => {
  stub(mongoose, 'startSession', async () => createSession());
  stub(Payment, 'findOne', async () => {
    assert.fail('invalid webhook signature must not look up a payment');
  });

  const res = createResponse();
  await paymentController.handleWebhook(
    {
      body: Buffer.from('{"event":"payment.captured"}'),
      headers: { 'x-razorpay-signature': '0'.repeat(64) },
    },
    res
  );

  assert.equal(res.statusCode, 400);
});

test('captured webhook signature is verified and duplicate capture events are idempotent', async () => {
  const paymentId = 'payment_test_1';
  const entity = {
    id: paymentId,
    order_id: 'order_test_1',
    amount: 125000,
    currency: 'INR',
  };
  const payment = {
    _id: 'payment-id',
    bookingId: '507f1f77bcf86cd799439013',
    status: 'created',
    totalAmount: 125000,
  };
  const session = createSession();
  let paymentUpdates = 0;
  let bookingUpdates = 0;

  stub(mongoose, 'startSession', async () => session);
  stub(Payment, 'findOne', async () => payment);
  stub(Payment, 'findOneAndUpdate', async () => {
    paymentUpdates += 1;
    return { ...payment, status: 'captured', razorpayPaymentId: paymentId };
  });
  stub(Booking, 'findOneAndUpdate', async () => {
    bookingUpdates += 1;
    return { paymentStatus: 'paid_online' };
  });

  const request = webhookRequest('payment.captured', entity);
  const firstResponse = createResponse();
  await paymentController.handleWebhook(request, firstResponse);

  assert.equal(firstResponse.statusCode, 200);
  assert.equal(paymentUpdates, 1);
  assert.equal(bookingUpdates, 1);

  stub(Payment, 'findOne', async () => ({
    ...payment,
    status: 'captured',
    razorpayPaymentId: paymentId,
  }));
  const duplicateResponse = createResponse();
  await paymentController.handleWebhook(request, duplicateResponse);

  assert.equal(duplicateResponse.statusCode, 200);
  assert.equal(paymentUpdates, 1);
  assert.equal(bookingUpdates, 1);
});

test('failed webhook marks payment failed and releases booking payment state', async () => {
  const payment = {
    _id: 'payment-id',
    bookingId: '507f1f77bcf86cd799439013',
    status: 'created',
    totalAmount: 125000,
  };
  const session = createSession();
  let bookingUpdate;

  stub(mongoose, 'startSession', async () => session);
  stub(Payment, 'findOne', async () => payment);
  stub(Payment, 'findOneAndUpdate', async () => ({ ...payment, status: 'failed' }));
  stub(Booking, 'updateOne', async (filter, update, options) => {
    bookingUpdate = { filter, update, options };
  });

  const res = createResponse();
  await paymentController.handleWebhook(
    webhookRequest('payment.failed', {
      id: 'payment_test_1',
      order_id: 'order_test_1',
      amount: 125000,
      currency: 'INR',
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(bookingUpdate.filter.paymentStatus, 'payment_pending');
  assert.equal(bookingUpdate.update.$set.paymentStatus, 'unpaid');
  assert.equal(bookingUpdate.options.session, session);
});
