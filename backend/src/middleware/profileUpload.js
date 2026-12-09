
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const PROFILE_DIR = path.resolve(
  __dirname,
  '../../uploads/profiles'
);

fs.mkdirSync(PROFILE_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, PROFILE_DIR);
  },

  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const randomName = crypto.randomBytes(16).toString('hex');

    cb(null, `${Date.now()}-${randomName}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = [
    'image/jpeg',
    'image/png',
    'image/webp',
  ];

  if (!allowed.includes(file.mimetype)) {
    return cb(new Error('Only JPG, PNG and WEBP images are allowed'));
  }

  cb(null, true);
};

const uploadProfileImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 2 * 1024 * 1024,
  },
});

module.exports = {
  uploadProfileImage,
  PROFILE_DIR,
};
