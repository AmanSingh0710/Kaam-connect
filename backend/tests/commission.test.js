const test = require('node:test');
const assert = require('node:assert/strict');

// Pure logic verification for ₹10 commission state machine & idempotency
function processCommissionTransition({ booking, wallet, fee = 10, idempotencyKey }) {
  if (booking.commissionStatus === 'charged' && booking.commissionIdempotencyKey === idempotencyKey) {
    return { status: 200, idempotentReplay: true, booking, wallet };
  }
  if (booking.bookingStatus !== 'pending') {
    return { status: 409, error: 'Booking is not pending', booking, wallet };
  }
  if (wallet.balance < fee) {
    return { status: 402, error: 'INSUFFICIENT_WALLET_BALANCE', booking, wallet };
  }
  const nextWallet = { ...wallet, balance: wallet.balance - fee };
  const nextBooking = {
    ...booking,
    bookingStatus: 'confirmed',
    commissionStatus: 'charged',
    commissionIdempotencyKey: idempotencyKey,
  };
  return { status: 200, idempotentReplay: false, booking: nextBooking, wallet: nextWallet };
}

test('Successful booking deducts ₹10 commission exactly once', () => {
  const res = processCommissionTransition({
    booking: { id: 'b1', bookingStatus: 'pending', commissionStatus: 'not_applicable' },
    wallet: { balance: 50 },
    idempotencyKey: 'comm_b1',
  });
  assert.equal(res.status, 200);
  assert.equal(res.wallet.balance, 40);
  assert.equal(res.booking.bookingStatus, 'confirmed');
  assert.equal(res.booking.commissionStatus, 'charged');
});

test('Duplicate accept request with same idempotency key does NOT double-charge', () => {
  const first = processCommissionTransition({
    booking: { id: 'b2', bookingStatus: 'pending', commissionStatus: 'not_applicable' },
    wallet: { balance: 50 },
    idempotencyKey: 'comm_b2',
  });
  const second = processCommissionTransition({
    booking: first.booking,
    wallet: first.wallet,
    idempotencyKey: 'comm_b2',
  });
  assert.equal(second.status, 200);
  assert.equal(second.idempotentReplay, true);
  assert.equal(second.wallet.balance, 40);
});

test('Insufficient wallet balance (< ₹10) blocks confirmation and preserves ₹5 balance', () => {
  const res = processCommissionTransition({
    booking: { id: 'b3', bookingStatus: 'pending', commissionStatus: 'not_applicable' },
    wallet: { balance: 5 },
    idempotencyKey: 'comm_b3',
  });
  assert.equal(res.status, 402);
  assert.equal(res.error, 'INSUFFICIENT_WALLET_BALANCE');
  assert.equal(res.wallet.balance, 5);
  assert.equal(res.booking.bookingStatus, 'pending');
});

test('Rejected booking never charges commission', () => {
  const rejected = { id: 'b4', bookingStatus: 'rejected', commissionStatus: 'not_applicable' };
  const res = processCommissionTransition({
    booking: rejected,
    wallet: { balance: 50 },
    idempotencyKey: 'comm_b4',
  });
  assert.equal(res.status, 409);
  assert.equal(res.wallet.balance, 50);
});
