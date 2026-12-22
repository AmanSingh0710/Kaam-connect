const express = require('express');
const { z } = require('zod');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const bookingController = require('../controllers/bookingController');

const router = express.Router();

const createBookingSchema = z.object({
  body: z.object({
    labourId: z.string().min(12),
    category: z.string().min(2),
    bookingDate: z.string().min(4),
    startTime: z.string().min(2),
    duration: z.number().int().min(1).max(30),
    rateType: z.enum(['hourly', 'daily']),
    workAddress: z.string().min(5),
    jobDescription: z.string().min(5).max(1000),
    lat: z.number().min(-90).max(90).optional(),
    lng: z.number().min(-180).max(180).optional(),
  }).refine(
    ({ lat, lng }) => (lat === undefined) === (lng === undefined),
    { message: 'Provide both coordinates', path: ['lat'] }
  ),
});

router.get('/my', authenticate, bookingController.getMyBookings);
router.post('/', authenticate, authorize('customer'), validate(createBookingSchema), bookingController.createBooking);
router.post('/:id/accept', authenticate, authorize('labour'), bookingController.acceptBooking);
router.post('/:id/reject', authenticate, authorize('labour'), bookingController.rejectBooking);
router.post('/:id/cancel', authenticate, authorize('customer'), bookingController.cancelBooking);
router.post('/:id/start', authenticate, authorize('labour'), bookingController.startWorkAndGenerateCompletionOtp);
router.post('/:id/complete-otp', authenticate, authorize('labour'), bookingController.verifyWorkCompletionOtp);
router.get('/:id/contact', authenticate, bookingController.getPermittedContact);

module.exports = router;
