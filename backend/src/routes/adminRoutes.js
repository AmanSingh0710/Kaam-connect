const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const adminController = require('../controllers/adminController');

const router = express.Router();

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
router.get('/categories', adminController.manageCategories);
router.get('/settings', adminController.getPlatformSettings);
router.post('/categories', adminController.manageCategories);
router.post('/disputes/:id/resolve', adminController.resolveDispute);
router.put('/settings', adminController.updatePlatformSettings);

module.exports = router;
