const express = require('express');
const { z } = require('zod');

const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const legalController = require('../controllers/legalController');

const router = express.Router();

const consentSchema = z.object({
  body: z.object({
    documentType: z.enum(['privacy_policy', 'terms']),
    version: z.string().min(1).max(30),
    accepted: z.literal(true),
  }),
});

router.get('/documents', legalController.getDocuments);

router.post(
  '/consent',
  authenticate,
  validate(consentSchema),
  legalController.acceptConsent
);

router.get('/consent/me', authenticate, legalController.getMyConsent);

module.exports = router;