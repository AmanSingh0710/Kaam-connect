const test = require('node:test');
const assert = require('node:assert/strict');
const Booking = require('../src/models/Booking');
const Payment = require('../src/models/Payment');
const { cancelBooking } = require('../src/controllers/bookingController');

const originalBookingExists = Booking.exists;
const originalFindOneAndUpdate = Booking.findOneAndUpdate;
const originalPaymentExists = Payment.exists;

test.afterEach(() => {
  Booking.exists = originalBookingExists;
  Booking.findOneAndUpdate = originalFindOneAndUpdate;
  Payment.exists = originalPaymentExists;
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

function createRequest() {
  return {
    params: { id: '507f1f77bcf86cd799439013' },
    body: { reason: 'Schedule changed' },
    user: { _id: '507f1f77bcf86cd799439011' },
  };
}

test('cancellation is rejected when an active Razorpay payment exists', async () => {
  Payment.exists = async filter => {
    assert.deepEqual(filter.status, { $in: ['created', 'authorized'] });
    return { _id: '507f1f77bcf86cd799439014' };
  };
  Booking.findOneAndUpdate = async () => {
    assert.fail('must not cancel while a payment is active');
  };

  const res = createResponse();
  await cancelBooking(createRequest(), res, assert.fail);

  assert.equal(res.statusCode, 409);
  assert.match(res.body.message, /Payment is being processed/);
});

test('conditional cancellation update prevents a concurrent order claim', async () => {
  Payment.exists = async () => null;
  Booking.findOneAndUpdate = async filter => {
    assert.deepEqual(filter.paymentStatus.$nin, ['payment_pending', 'paid_online']);
    return null;
  };
  Booking.exists = async () => ({ _id: '507f1f77bcf86cd799439013' });

  const res = createResponse();
  await cancelBooking(createRequest(), res, assert.fail);

  assert.equal(res.statusCode, 409);
  assert.equal(res.body.message, 'Booking cannot be cancelled in current state');
});

test('paid online booking cannot be cancelled without a refund', async () => {
  Payment.exists = async () => null;
  Booking.findOneAndUpdate = async filter => {
    assert.ok(filter.paymentStatus.$nin.includes('paid_online'));
    return null;
  };
  Booking.exists = async () => ({ _id: '507f1f77bcf86cd799439013' });

  const res = createResponse();
  await cancelBooking(createRequest(), res, assert.fail);

  assert.equal(res.statusCode, 409);
});

test('an unpaid booking remains cancellable', async () => {
  Payment.exists = async () => null;
  Booking.findOneAndUpdate = async (_filter, update) => ({
    bookingStatus: update.$set.bookingStatus,
    cancellationReason: update.$set.cancellationReason,
    canCall: update.$set.canCall,
    commissionStatus: 'charged',
  });

  const res = createResponse();
  await cancelBooking(createRequest(), res, assert.fail);

  assert.equal(res.statusCode, 200);
  assert.equal(res.body.booking.bookingStatus, 'cancelled');
  assert.equal(res.body.booking.canCall, false);
});
