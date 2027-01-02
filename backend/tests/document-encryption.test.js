const test = require('node:test');
const assert = require('node:assert/strict');

const {
  encryptDocument,
  decryptDocument,
  isEncryptedDocument,
} = require('../src/utils/documentEncryption');

test('encrypted document round trips and passes integrity verification', () => {
  const key = '11'.repeat(32);
  const plaintext = Buffer.from('%PDF-1.7\nencrypted-at-rest test');

  const encrypted = encryptDocument(plaintext, key);

  assert.equal(isEncryptedDocument(encrypted), true);
  assert.notDeepEqual(encrypted, plaintext);
  assert.deepEqual(decryptDocument(encrypted, key), plaintext);
});

test('tampered encrypted documents fail authentication', () => {
  const key = '22'.repeat(32);
  const encrypted = encryptDocument(Buffer.from('identity document'), key);
  encrypted[encrypted.length - 1] ^= 1;

  assert.throws(
    () => decryptDocument(encrypted, key),
    /Unsupported state|authentication|authenticate/i
  );
});

test('encrypted documents cannot be decrypted with a different key', () => {
  const encrypted = encryptDocument(Buffer.from('private document'), '33'.repeat(32));

  assert.throws(
    () => decryptDocument(encrypted, '44'.repeat(32)),
    /Unsupported state|authentication|authenticate/i
  );
});

test('document encryption rejects an invalid key', () => {
  assert.throws(
    () => encryptDocument(Buffer.from('document'), 'not-a-32-byte-key'),
    /32-byte hexadecimal/
  );
});

test('new documents cannot be written without an encryption key', () => {
  assert.throws(
    () => encryptDocument(Buffer.from('document'), ''),
    /DOCUMENT_ENCRYPTION_KEY is required/
  );
});

test('legacy plaintext documents are recognized as plaintext', () => {
  assert.equal(isEncryptedDocument(Buffer.from('%PDF-1.7 legacy document')), false);
});
