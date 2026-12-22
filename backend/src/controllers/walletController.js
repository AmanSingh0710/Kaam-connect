const crypto = require('crypto');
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

async function topupWallet(req, res, next) {
  try {
    const amount = Number(req.body.amount);
    const paymentMethod = req.body.paymentMethod || 'upi';
    if (!amount || amount < 10 || amount > 10000) {
      return res.status(400).json({ success: false, message: 'Top-up amount must be between ₹10 and ₹10,000' });
    }

    const wallet = await Wallet.findOneAndUpdate(
      { userId: req.user._id },
      { $inc: { balance: amount, totalCredited: amount } },
      { returnDocument: 'after', upsert: true }
    );

    const transaction = await Transaction.create({
      userId: req.user._id,
      transactionType: 'wallet_topup',
      amount,
      balanceAfter: wallet.balance,
      referenceId: `KC-TOP-${crypto.randomBytes(6).toString('hex').toUpperCase()}`,
      description: `Wallet recharge via ${paymentMethod.toUpperCase()}`,
      paymentMethod,
      status: 'completed',
    });

    res.json({ success: true, wallet, transaction });
  } catch (err) {
    next(err);
  }
}

module.exports = { getMyWallet, topupWallet };
