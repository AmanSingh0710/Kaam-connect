const { connectDatabase } = require('../config/db');
const Category = require('../models/Category');
const PlatformSettings = require('../models/PlatformSettings');

const CATEGORIES = [
  { name: 'Electrician', nameHi: 'इलेक्ट्रीशियन', slug: 'electrician', icon: 'zap', suggestedHourlyRate: 250, suggestedDailyRate: 950 },
  { name: 'Plumber', nameHi: 'प्लंबर', slug: 'plumber', icon: 'droplet', suggestedHourlyRate: 250, suggestedDailyRate: 900 },
  { name: 'Carpenter', nameHi: 'बढ़ई', slug: 'carpenter', icon: 'hammer', suggestedHourlyRate: 300, suggestedDailyRate: 1100 },
  { name: 'Painter', nameHi: 'पेंटर', slug: 'painter', icon: 'paintbrush', suggestedHourlyRate: 220, suggestedDailyRate: 850 },
  { name: 'Mason', nameHi: 'राजमिस्त्री', slug: 'mason', icon: 'layers', suggestedHourlyRate: 280, suggestedDailyRate: 1050 },
  { name: 'Construction Worker', nameHi: 'निर्माण मजदूर', slug: 'construction-worker', icon: 'hard-hat', suggestedHourlyRate: 180, suggestedDailyRate: 700 },
  { name: 'House Cleaning', nameHi: 'घर की सफाई', slug: 'house-cleaning', icon: 'sparkles', suggestedHourlyRate: 180, suggestedDailyRate: 650 },
  { name: 'Housekeeping', nameHi: 'हाउसकीपिंग', slug: 'housekeeping', icon: 'home', suggestedHourlyRate: 170, suggestedDailyRate: 600 },
  { name: 'Gardener', nameHi: 'माली', slug: 'gardener', icon: 'trees', suggestedHourlyRate: 180, suggestedDailyRate: 650 },
  { name: 'AC Technician', nameHi: 'एसी तकनीशियन', slug: 'ac-technician', icon: 'wind', suggestedHourlyRate: 350, suggestedDailyRate: 1300 },
  { name: 'Welder', nameHi: 'वेल्डर', slug: 'welder', icon: 'flame', suggestedHourlyRate: 300, suggestedDailyRate: 1150 },
  { name: 'General Labour', nameHi: 'सामान्य मजदूर', slug: 'general-labour', icon: 'users', suggestedHourlyRate: 160, suggestedDailyRate: 600 },
];

async function run() {
  await connectDatabase();
  for (const cat of CATEGORIES) {
    await Category.findOneAndUpdate({ slug: cat.slug }, { $set: cat }, { upsert: true });
  }
  await PlatformSettings.findOneAndUpdate(
    { singletonKey: 'GLOBAL' },
    { $setOnInsert: { commissionAmountInr: 10, commissionPayer: 'labour', allowNegativeWallet: false } },
    { upsert: true }
  );
  console.log('Seeded 12 KaamConnect categories and global ₹10 commission settings');
  process.exit(0);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
