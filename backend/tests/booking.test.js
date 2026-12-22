const test = require('node:test');
const assert = require('node:assert/strict');
const Booking = require('../src/models/Booking');

function createBooking(overrides = {}) {
  return new Booking({
    customerId: '507f1f77bcf86cd799439011',
    labourId: '507f1f77bcf86cd799439012',
    category: 'Electrician',
    bookingDate: '2026-12-22',
    startTime: '10:00',
    duration: 2,
    rateType: 'hourly',
    agreedRate: 500,
    estimatedTotal: 1000,
    workAddress: '12 Example Street',
    jobDescription: 'Repair an electrical socket',
    ...overrides,
  });
}

test('Booking can be created without location permission coordinates', async () => {
  await assert.doesNotReject(() => createBooking().validate());
});

test('Booking rejects out-of-range location coordinates', async () => {
  const booking = createBooking({
    workCoordinates: {
      type: 'Point',
      coordinates: [181, 90],
    },
  });

  await assert.rejects(booking.validate(), error =>
    Boolean(error.errors['workCoordinates.coordinates'])
  );
});
