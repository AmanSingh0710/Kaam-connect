
const fs = require('fs');
const path = require('path');

const PRIVATE_DOC_DIR = path.resolve(
  process.env.PRIVATE_UPLOAD_DIR ||
  path.join(process.cwd(), 'private_uploads', 'identity_docs')
);

fs.mkdirSync(PRIVATE_DOC_DIR, {
  recursive: true,
  mode: 0o700,
});

module.exports = {
  PRIVATE_DOC_DIR,
};
