const express = require('express');
const { authenticate, authorize } = require('../middleware/auth');
const walletController = require('../controllers/walletController');

const router = express.Router();

router.get('/', authenticate, authorize('labour', 'customer'), walletController.getMyWallet);
router.post('/topup', authenticate, authorize('labour', 'customer'), walletController.topupWallet);

module.exports = router;
