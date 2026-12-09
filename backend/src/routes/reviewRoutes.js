const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const reviewController = require('../controllers/reviewController');

const router = express.Router();

router.post('/', authenticate, authorize('customer'), reviewController.submitReview);
router.post('/complaints', authenticate, reviewController.createComplaint);

module.exports = router;
