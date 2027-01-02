const express = require('express');
const { z } = require('zod');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const adminController = require('../controllers/adminController');

const router = express.Router();
const deletionIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Valid deletion request ID required'),
  }),
  body: z.object({
    action: z.enum(['under_review', 'rejected']),
    note: z.string().max(500).optional(),
  }),
});

router.use(authenticate, authorize('admin'));

router.get('/stats', adminController.getDashboardStats);
router.get('/users', adminController.listUsers);
router.patch('/users/:userId/suspend', adminController.toggleUserSuspension);
router.get('/verifications', adminController.listPendingVerifications);
router.get('/verifications/:id/document', adminController.streamVerificationDocument);
router.post('/verifications/:id/review', adminController.reviewVerification);
router.get('/bookings', adminController.listAllBookings);
router.get('/transactions', adminController.listTransactions);
router.get('/reviews', adminController.listReviews);
router.get('/account-deletions', adminController.listAccountDeletionRequests);
router.post(
  '/account-deletions/:id/review',
  validate(deletionIdSchema),
  adminController.reviewAccountDeletionRequest
);
router.post(
  '/account-deletions/:id/process',
  validate(z.object({
    params: z.object({
      id: z.string().regex(/^[a-fA-F0-9]{24}$/, 'Valid deletion request ID required'),
    }),
    body: z.object({}),
  })),
  adminController.processAccountDeletionRequest
);
router.get('/categories', adminController.manageCategories);
router.get('/settings', adminController.getPlatformSettings);
router.post('/categories', adminController.manageCategories);
router.post('/disputes/:id/resolve', adminController.resolveDispute);
router.put('/settings', adminController.updatePlatformSettings);

module.exports = router;
