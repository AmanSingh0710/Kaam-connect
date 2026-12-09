const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');

const PRIVATE_DOC_DIR = path.resolve(__dirname, '../../private_uploads/identity_docs');
fs.mkdirSync(PRIVATE_DOC_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, PRIVATE_DOC_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    const randomName = crypto.randomBytes(16).toString('hex');
    cb(null, `${Date.now()}-${randomName}${ext}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowed = ['image/jpeg', 'image/png', 'application/pdf'];
  if (!allowed.includes(file.mimetype)) {
    return cb(new Error('Only JPG, PNG, and PDF identity documents are permitted'));
  }
  cb(null, true);
};

const uploadIdentityDoc = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 },
});

module.exports = { uploadIdentityDoc, PRIVATE_DOC_DIR };
