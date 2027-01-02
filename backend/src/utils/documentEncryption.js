const crypto = require('crypto');

const MAGIC = 'KCENC1';

function getKey(hexKey) {
  if (!hexKey) {
    throw new Error('DOCUMENT_ENCRYPTION_KEY is required to encrypt documents');
  }
  if (!/^[a-fA-F0-9]{64}$/.test(hexKey)) {
    throw new Error('DOCUMENT_ENCRYPTION_KEY must be a 32-byte hexadecimal key');
  }
  return Buffer.from(hexKey, 'hex');
}

function encryptDocument(buffer, hexKey) {
  const key = getKey(hexKey);
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('Document contents must be a buffer');
  }

  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const tag = cipher.getAuthTag();

  return Buffer.concat([
    Buffer.from(MAGIC, 'utf8'),
    iv,
    tag,
    encrypted,
  ]);
}

function decryptDocument(buffer, hexKey) {
  const key = getKey(hexKey);
  if (!key) throw new Error('Document encryption key is unavailable');
  if (buffer.subarray(0, MAGIC.length).toString('utf8') !== MAGIC) {
    throw new Error('Invalid encrypted document format');
  }

  let offset = MAGIC.length;
  const iv = buffer.subarray(offset, offset + 12);
  offset += 12;
  const tag = buffer.subarray(offset, offset + 16);
  offset += 16;
  const encrypted = buffer.subarray(offset);

  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

function isEncryptedDocument(buffer) {
  return Buffer.isBuffer(buffer) &&
    buffer.subarray(0, MAGIC.length).toString('utf8') === MAGIC;
}

module.exports = {
  encryptDocument,
  decryptDocument,
  isEncryptedDocument,
};
