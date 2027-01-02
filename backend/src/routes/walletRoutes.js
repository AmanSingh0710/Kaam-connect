const express = require('express');
const { z } = require('zod');
const { authenticate, authorize } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const walletController = require('../controllers/walletController');
const walletTopupController = require('../controllers/walletTopupController');

const router = express.Router();

router.get('/', authenticate, authorize('labour', 'customer'), walletController.getMyWallet);
router.post(
  '/topup',
  authenticate,
  authorize('labour', 'customer'),
  validate(z.object({
    body: z.object({
      amount: z.number().int().min(10).max(10000),
      paymentMethod: z.enum(['upi', 'card']).optional(),
    }),
  })),
  walletTopupController.createOrder
);
router.post(
  '/topup/verify',
  authenticate,
  authorize('labour', 'customer'),
  validate(z.object({
    body: z.object({
      razorpay_order_id: z.string().min(1).max(128),
      razorpay_payment_id: z.string().min(1).max(128),
      razorpay_signature: z.string().regex(/^[a-fA-F0-9]{64}$/),
    }),
  })),
  walletTopupController.verifyPayment
);

module.exports = router;
