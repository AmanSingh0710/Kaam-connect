const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');

process.env.RAZORPAY_KEY_ID = 'rzp_test_public_key';
process.env.RAZORPAY_KEY_SECRET = 'test_private_key';
process.env.RAZORPAY_WEBHOOK_SECRET = 'test_webhook_secret';

const WalletTopup = require('../src/models/WalletTopup');
const Wallet = require('../src/models/Wallet');
const Transaction = require('../src/models/Transaction');
const razorpayConfig = require('../src/config/razorpay');
const originalGetRazorpay = razorpayConfig.getRazorpay;
const originalMethods = new Map();
const razorpay = {
  orders: { create: async () => ({}) },
  payments: { fetch: async () => ({}) },
};

razorpayConfig.getRazorpay = () => razorpay;
const walletTopupController = require('../src/controllers/walletTopupController');
const walletRoutes = require('../src/routes/walletRoutes');
const paymentController = require('../src/controllers/paymentController');

function stub(target, name, implementation) {
  const key = `${target.modelName || 'mongoose'}.${name}`;
  if (!originalMethods.has(key)) {
    originalMethods.set(key, { target, name, implementation: target[name] });
  }
  target[name] = implementation;
}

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
    startTransaction() { active = true; },
    inTransaction() { return active; },
    async commitTransaction() { active = false; },
    async abortTransaction() { active = false; },
    async endSession() {},
  };
}

function paymentSignature(orderId, paymentId) {
  return crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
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
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET)
        .update(body)
        .digest('hex'),
    },
  };
}

function verifyRequest(orderId, paymentId, signature) {
  return {
    body: {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    },
    user: { _id: '507f1f77bcf86cd799439011' },
  };
}

test.afterEach(() => {
  for (const { target, name, implementation } of originalMethods.values()) {
    target[name] = implementation;
  }
  originalMethods.clear();
});

test.after(() => {
  razorpayConfig.getRazorpay = originalGetRazorpay;
});

test('wallet top-up order is created once and bound to the idempotency key', async () => {
  const userId = '507f1f77bcf86cd799439011';
  let createdTopup;
  let orderOptions;

  stub(WalletTopup, 'findOne', async () => null);
  stub(WalletTopup, 'create', async document => {
    createdTopup = { ...document, _id: 'topup-id' };
    return createdTopup;
  });
  stub(razorpay.orders, 'create', async options => {
    orderOptions = options;
    return { id: 'order_wallet_1', amount: 10000, currency: 'INR' };
  });
  stub(WalletTopup, 'findOneAndUpdate', async (_filter, update) => ({
    ...createdTopup,
    ...update.$set,
  }));

  const res = createResponse();
  await walletTopupController.createOrder(
    {
      body: { amount: 100, paymentMethod: 'upi' },
      headers: { 'x-idempotency-key': 'topup-test-key-0001' },
      user: { _id: userId },
    },
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 201);
  assert.equal(res.body.orderId, 'order_wallet_1');
  assert.equal(orderOptions.amount, 10000);
  assert.equal(orderOptions.notes.userId, userId);
  assert.equal(orderOptions.notes.paymentPurpose, 'wallet_topup');
  assert.equal(createdTopup.idempotencyKey, 'topup-test-key-0001');
});

test('a repeated top-up idempotency key reuses its order without creating a second order', async () => {
  const existing = {
    userId: { toString: () => '507f1f77bcf86cd799439011' },
    amountInr: 100,
    paymentMethod: 'upi',
    amountPaise: 10000,
    razorpayOrderId: 'order_existing_topup',
    currency: 'INR',
    status: 'created',
  };
  stub(WalletTopup, 'findOne', async () => existing);
  stub(razorpay.orders, 'create', async () => {
    assert.fail('an existing idempotency key must not create another order');
  });

  const res = createResponse();
  await walletTopupController.createOrder(
    {
      body: { amount: 100, paymentMethod: 'upi' },
      headers: { 'x-idempotency-key': 'topup-test-key-0001' },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.orderId, 'order_existing_topup');

  const mismatchedRes = createResponse();
  await walletTopupController.createOrder(
    {
      body: { amount: 200, paymentMethod: 'upi' },
      headers: { 'x-idempotency-key': 'topup-test-key-0001' },
      user: { _id: '507f1f77bcf86cd799439011' },
    },
    mismatchedRes,
    error => { throw error; }
  );
  assert.equal(mismatchedRes.statusCode, 409);
});

test('wallet verification rejects invalid signatures before Razorpay fetch', async () => {
  stub(WalletTopup, 'findOne', async () => ({
    _id: 'topup-id',
    status: 'created',
    razorpayOrderId: 'order_wallet_1',
    amountPaise: 10000,
  }));
  stub(razorpay.payments, 'fetch', async () => {
    assert.fail('invalid signatures must not fetch payment details');
  });

  const res = createResponse();
  await walletTopupController.verifyPayment(
    verifyRequest('order_wallet_1', 'pay_wallet_1', 'invalid'),
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 400);
  assert.equal(res.body.message, 'Invalid payment signature');
});

test('wallet is credited only after captured payment evidence and in one transaction', async () => {
  const orderId = 'order_wallet_1';
  const paymentId = 'pay_wallet_1';
  const topup = {
    _id: 'topup-id',
    userId: '507f1f77bcf86cd799439011',
    status: 'created',
    razorpayOrderId: orderId,
    amountInr: 100,
    amountPaise: 10000,
  };
  const session = createSession();
  let walletUpdate;
  let transactionDocuments;

  stub(WalletTopup, 'findOne', async () => topup);
  stub(razorpay.payments, 'fetch', async () => ({
    id: paymentId,
    order_id: orderId,
    status: 'captured',
    amount: 10000,
    currency: 'INR',
  }));
  stub(mongoose, 'startSession', async () => session);
  stub(WalletTopup, 'findOneAndUpdate', async (_filter, update, options) => {
    assert.equal(options.session, session);
    return { ...topup, ...update.$set };
  });
  stub(Wallet, 'findOneAndUpdate', async (_filter, update, options) => {
    walletUpdate = { update, options };
    return { balance: 140, totalCredited: 140 };
  });
  stub(Transaction, 'create', async (documents, options) => {
    transactionDocuments = { documents, options };
    return documents;
  });

  const res = createResponse();
  await walletTopupController.verifyPayment(
    verifyRequest(orderId, paymentId, paymentSignature(orderId, paymentId)),
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.topupStatus, 'captured');
  assert.equal(walletUpdate.update.$inc.balance, 100);
  assert.equal(walletUpdate.options.session, session);
  assert.equal(transactionDocuments.documents[0].transactionType, 'wallet_topup');
  assert.equal(transactionDocuments.documents[0].amount, 100);
  assert.equal(transactionDocuments.documents[0].idempotencyKey, 'wallet_topup_topup-id');
  assert.equal(transactionDocuments.options.session, session);
});

test('wallet verification leaves pending payments uncredited', async () => {
  const orderId = 'order_wallet_2';
  const topup = {
    _id: 'topup-id',
    status: 'created',
    razorpayOrderId: orderId,
    amountPaise: 10000,
  };
  let update;

  stub(WalletTopup, 'findOne', async () => topup);
  stub(razorpay.payments, 'fetch', async () => ({
    id: 'pay_wallet_2',
    order_id: orderId,
    status: 'authorized',
    amount: 10000,
    currency: 'INR',
  }));
  stub(WalletTopup, 'updateOne', async (_filter, updateDocument) => {
    update = updateDocument;
  });
  stub(mongoose, 'startSession', async () => {
    assert.fail('pending payment must not start a wallet-credit transaction');
  });
  const res = createResponse();
  await walletTopupController.verifyPayment(
    verifyRequest(orderId, 'pay_wallet_2', paymentSignature(orderId, 'pay_wallet_2')),
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 202);
  assert.equal(res.body.topupStatus, 'pending');
  assert.equal(update.$set.status, 'authorized');
});

test('signed capture webhook credits a wallet top-up idempotently', async () => {
  const topup = {
    _id: 'topup-webhook',
    userId: '507f1f77bcf86cd799439011',
    status: 'created',
    razorpayOrderId: 'order_wallet_webhook',
    amountInr: 100,
    amountPaise: 10000,
  };
  const session = createSession();
  let credits = 0;
  let transactions = 0;

  stub(mongoose, 'startSession', async () => session);
  stub(WalletTopup, 'findOne', async () => topup);
  stub(WalletTopup, 'findOneAndUpdate', async (_filter, update) => {
    Object.assign(topup, update.$set);
    return topup;
  });
  stub(Wallet, 'findOneAndUpdate', async () => {
    credits += 1;
    return { balance: 100 };
  });
  stub(Transaction, 'create', async documents => {
    transactions += documents.length;
    return documents;
  });

  const req = webhookRequest('payment.captured', {
    id: 'pay_wallet_webhook',
    order_id: topup.razorpayOrderId,
    status: 'captured',
    amount: topup.amountPaise,
    currency: 'INR',
  });

  const res = createResponse();
  await paymentController.handleWebhook(req, res);
  const replayResponse = createResponse();
  await paymentController.handleWebhook(req, replayResponse);

  assert.equal(res.statusCode, 200);
  assert.equal(replayResponse.statusCode, 200);
  assert.equal(credits, 1);
  assert.equal(transactions, 1);
});

test('failed wallet webhook marks the top-up failed without crediting it', async () => {
  const topup = {
    _id: 'topup-failed',
    amountPaise: 10000,
    razorpayOrderId: 'order_wallet_failed',
    status: 'created',
  };
  let update;
  stub(mongoose, 'startSession', async () => createSession());
  stub(WalletTopup, 'findOne', async () => topup);
  stub(WalletTopup, 'updateOne', async (_filter, updateDocument) => {
    update = updateDocument;
  });
  stub(Wallet, 'findOneAndUpdate', async () => {
    assert.fail('failed payments must not credit the wallet');
  });

  const res = createResponse();
  await paymentController.handleWebhook(
    webhookRequest('payment.failed', {
      id: 'pay_wallet_failed',
      order_id: topup.razorpayOrderId,
      status: 'failed',
      amount: topup.amountPaise,
      currency: 'INR',
    }),
    res
  );

  assert.equal(res.statusCode, 200);
  assert.equal(update.$set.status, 'failed');
});

test('wallet top-up endpoints require a customer or labour role', () => {
  for (const layer of walletRoutes.stack.filter(item => item.route)) {
    const authorizeUser = layer.route.stack[1].handle;
    const res = createResponse();
    let nextCalled = false;
    authorizeUser(
      { user: { role: 'admin' } },
      res,
      () => { nextCalled = true; }
    );
    assert.equal(res.statusCode, 403);
    assert.equal(nextCalled, false);
  }
});
