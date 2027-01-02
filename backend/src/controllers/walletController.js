const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');

async function getMyWallet(req, res, next) {
  try {
    let wallet = await Wallet.findOne({ userId: req.user._id }).lean();
    if (!wallet) {
      wallet = await Wallet.create({ userId: req.user._id, balance: 0, currency: 'INR' });
    }
    const transactions = await Transaction.find({ userId: req.user._id }).sort({ createdAt: -1 }).limit(50).lean();
    res.json({ success: true, wallet, transactions });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyWallet };
