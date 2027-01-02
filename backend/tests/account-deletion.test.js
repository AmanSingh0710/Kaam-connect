const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

const AccountDeletionRequest = require('../src/models/AccountDeletionRequest');
const Booking = require('../src/models/Booking');
const Complaint = require('../src/models/Complaint');
const CustomerProfile = require('../src/models/CustomerProfile');
const IdentityVerification = require('../src/models/IdentityVerification');
const LabourProfile = require('../src/models/LabourProfile');
const Payment = require('../src/models/Payment');
const Review = require('../src/models/Review');
const User = require('../src/models/User');
const Wallet = require('../src/models/Wallet');
const { PRIVATE_DOC_DIR } = require('../src/config/privateStorage');
const deletionController = require('../src/controllers/accountDeletionController');
const {
  processDeletionRequest,
  reviewDeletionRequest,
} = require('../src/services/accountDeletionService');

const originalMethods = new Map();
const requestId = '507f1f77bcf86cd799439021';
const adminId = '507f1f77bcf86cd799439022';
const userId = '507f1f77bcf86cd799439023';

function stub(target, name, implementation) {
  const key = `${target.modelName || 'mongoose'}.${name}`;
  if (!originalMethods.has(key)) {
    originalMethods.set(key, { target, name, implementation: target[name] });
  }
  target[name] = implementation;
}

function response() {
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

function queryResult(value) {
  return {
    select() { return this; },
    lean: async () => value,
  };
}

function setupDeletionMocks({
  role = 'customer',
  bookingBlocker = false,
  paymentBlocker = false,
  disputeBlocker = false,
  walletBalance = 0,
} = {}) {
  const request = {
    _id: requestId,
    userId,
    role,
    status: 'pending',
    auditTrail: [],
    activeRequestKey: userId,
  };
  const user = {
    _id: userId,
    role,
    name: 'Test Account',
    phone: '+911234567890',
    email: 'test@example.com',
    profileImage: '',
    isActive: true,
    isSuspended: false,
  };
  let retainedBookingUpdate;
  let retainedUserUpdate;

  stub(AccountDeletionRequest, 'findById', async () => request);
  stub(AccountDeletionRequest, 'findOneAndUpdate', async (_filter, update) => {
    Object.assign(request, update.$set || {});
    for (const key of Object.keys(update.$unset || {})) delete request[key];
    if (update.$push?.auditTrail) request.auditTrail.push(update.$push.auditTrail);
    return request;
  });
  stub(User, 'findById', async () => user);
  stub(User, 'findOneAndUpdate', async (_filter, update) => {
    Object.assign(user, update.$set || {});
    return user;
  });
  stub(User, 'updateOne', async (_filter, update) => {
    retainedUserUpdate = update;
    Object.assign(user, update.$set || {});
    for (const key of Object.keys(update.$unset || {})) delete user[key];
    return { matchedCount: 1 };
  });
  stub(Booking, 'exists', async () => bookingBlocker);
  stub(Booking, 'updateMany', async (_filter, update) => {
    retainedBookingUpdate = update;
  });
  stub(Payment, 'exists', async () => paymentBlocker);
  stub(Complaint, 'exists', async () => disputeBlocker);
  stub(Wallet, 'findOne', () => queryResult(
    walletBalance === null ? null : { balance: walletBalance }
  ));
  stub(IdentityVerification, 'findOne', () => queryResult(null));
  stub(IdentityVerification, 'deleteOne', async () => ({ deletedCount: 1 }));
  stub(CustomerProfile, 'deleteOne', async () => ({ deletedCount: 1 }));
  stub(LabourProfile, 'deleteOne', async () => ({ deletedCount: 1 }));
  stub(Review, 'updateMany', async () => ({ modifiedCount: 0 }));

  return {
    request,
    user,
    get retainedBookingUpdate() { return retainedBookingUpdate; },
    get retainedUserUpdate() { return retainedUserUpdate; },
  };
}

test.afterEach(() => {
  for (const { target, name, implementation } of originalMethods.values()) {
    target[name] = implementation;
  }
  originalMethods.clear();
});

test('authenticated customer can submit a recent-login deletion request', async () => {
  let created;
  stub(AccountDeletionRequest, 'findOne', () => queryResult(null));
  stub(AccountDeletionRequest, 'create', async document => {
    created = document;
    return { _id: requestId, ...document };
  });

  const res = response();
  await deletionController.requestDeletion(
    {
      user: { _id: userId, role: 'customer' },
      auth: { iat: Math.floor(Date.now() / 1000) },
      body: { reason: 'No longer need the account' },
    },
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 201);
  assert.equal(created.role, 'customer');
  assert.equal(created.auditTrail[0].action, 'requested');
});

test('labour request is accepted and admin review is auditable', async () => {
  let created;
  stub(AccountDeletionRequest, 'findOne', () => queryResult(null));
  stub(AccountDeletionRequest, 'create', async document => {
    created = { _id: requestId, ...document };
    return created;
  });
  const res = response();

  await deletionController.requestDeletion(
    {
      user: { _id: userId, role: 'labour' },
      auth: { iat: Math.floor(Date.now() / 1000) },
      body: {},
    },
    res,
    error => { throw error; }
  );
  assert.equal(res.statusCode, 201);
  assert.equal(created.role, 'labour');

  stub(AccountDeletionRequest, 'findOneAndUpdate', async (_filter, update) => ({
    ...created,
    ...update.$set,
    auditTrail: update.$push?.auditTrail,
  }));
  const reviewed = await reviewDeletionRequest({
    requestId,
    adminId,
    action: 'under_review',
    note: 'Ownership checked',
  });
  assert.equal(reviewed.status, 'under_review');
  assert.equal(reviewed.auditTrail.action, 'reviewed');
});

test('admin processing anonymizes personal fields, removes identity file, and retains financial records', async () => {
  const state = setupDeletionMocks();
  await fs.mkdir(PRIVATE_DOC_DIR, { recursive: true });
  const filename = `deletion-test-${Date.now()}.pdf`;
  const filePath = path.join(PRIVATE_DOC_DIR, filename);
  const profileFilename = `deletion-profile-${Date.now()}.png`;
  const profileDirectory = path.resolve(__dirname, '../uploads/profiles');
  const profilePath = path.join(profileDirectory, profileFilename);
  await fs.mkdir(profileDirectory, { recursive: true });
  await fs.writeFile(filePath, '%PDF-test');
  await fs.writeFile(profilePath, 'profile image fixture');
  state.user.profileImage = `/uploads/profiles/${profileFilename}`;
  stub(IdentityVerification, 'findOne', () => queryResult({
    secureDocumentReference: filename,
  }));

  try {
    const result = await processDeletionRequest({ requestId, adminId });

    assert.equal(result.request.status, 'completed');
    assert.equal(state.user.name, 'Deleted KaamConnect account');
    assert.equal(state.user.phone, `deleted_${userId}`);
    assert.equal(state.user.isActive, false);
    assert.equal(state.user.email, undefined);
    assert.deepEqual(state.user.fcmTokens, []);
    assert.equal(state.retainedBookingUpdate.$set.workAddress, '[redacted]');
    assert.equal(state.retainedBookingUpdate.$unset.workCoordinates, 1);
    assert.equal(state.request.activeRequestKey, undefined);
    assert.ok(state.request.auditTrail.some(event => event.action === 'completed'));
    await assert.rejects(fs.access(filePath), { code: 'ENOENT' });
    await assert.rejects(fs.access(profilePath), { code: 'ENOENT' });
  } finally {
    await fs.rm(filePath, { force: true });
    await fs.rm(profilePath, { force: true });
  }
});

test('admin can process labour deletion without scrubbing customer booking details', async () => {
  const state = setupDeletionMocks({ role: 'labour' });
  const result = await processDeletionRequest({ requestId, adminId });

  assert.equal(result.request.status, 'completed');
  assert.equal(state.user.role, 'labour');
  assert.equal(state.user.phone, `deleted_${userId}`);
  assert.equal(state.retainedBookingUpdate, undefined);
});

test('active booking blocks processing and restores account access', async () => {
  const state = setupDeletionMocks({ bookingBlocker: true });

  await assert.rejects(
    processDeletionRequest({ requestId, adminId }),
    error => error.statusCode === 409 && error.blockers.includes('active_booking')
  );

  assert.equal(state.user.isActive, true);
  assert.equal(state.request.status, 'under_review');
  assert.ok(state.request.auditTrail.some(event => event.action === 'processing_blocked'));
  assert.equal(state.retainedBookingUpdate, undefined);
});

test('pending payment, open dispute, and non-zero wallet block deletion', async () => {
  const state = setupDeletionMocks({
    paymentBlocker: true,
    disputeBlocker: true,
    walletBalance: 25,
  });

  await assert.rejects(
    processDeletionRequest({ requestId, adminId }),
    error => (
      error.statusCode === 409 &&
      error.blockers.includes('pending_payment') &&
      error.blockers.includes('open_dispute') &&
      error.blockers.includes('nonzero_wallet_balance')
    )
  );

  assert.equal(state.user.isActive, true);
  assert.equal(state.request.status, 'under_review');
});

test('unauthenticated or stale-login request cannot be submitted', async () => {
  const res = response();
  await deletionController.requestDeletion(
    {
      user: { _id: userId, role: 'customer' },
      auth: { iat: Math.floor(Date.now() / 1000) - 60 * 60 },
      body: {},
    },
    res,
    error => { throw error; }
  );

  assert.equal(res.statusCode, 401);
});
