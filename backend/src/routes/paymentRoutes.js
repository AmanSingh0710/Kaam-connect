
const express = require('express');
const router = express.Router();

const {
  createOrder,
  verifyPayment,
} = require('../controllers/paymentController');

const { authenticate, authorize } = require('../middleware/auth');

router.post('/create-order', authenticate, authorize('customer'), createOrder);

router.post('/verify', authenticate, authorize('customer'), verifyPayment);

module.exports = router;
