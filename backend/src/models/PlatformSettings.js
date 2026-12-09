const mongoose = require('mongoose');

const platformSettingsSchema = new mongoose.Schema(
  {
    singletonKey: { type: String, default: 'GLOBAL', unique: true },
    commissionAmountInr: { type: Number, default: 10, min: 0 },
    commissionPayer: { type: String, enum: ['labour', 'customer'], default: 'labour' },
    allowNegativeWallet: { type: Boolean, default: false },
    supportedFeeMethods: { type: [String], default: ['wallet', 'upi'] },
    minWorkerAge: { type: Number, default: 18 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('PlatformSettings', platformSettingsSchema);
