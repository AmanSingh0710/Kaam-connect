const express = require('express');
const { z } = require('zod');

const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');
const controller = require('../controllers/accountDeletionController');

const router = express.Router();

const requestSchema = z.object({
    body: z.object({
        reason: z.string().max(500).optional(),
    }),
});

router.use(authenticate);

router.post('/request', validate(requestSchema), controller.requestDeletion);

router.get('/status', controller.getDeletionStatus);

router.post('/:id/cancel', controller.cancelDeletion);

module.exports = router;