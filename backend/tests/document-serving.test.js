const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');

process.env.DOCUMENT_ENCRYPTION_KEY = '55'.repeat(32);

const IdentityVerification = require('../src/models/IdentityVerification');
const { PRIVATE_DOC_DIR } = require('../src/config/privateStorage');
const { encryptDocument } = require('../src/utils/documentEncryption');
const { streamVerificationDocument } = require('../src/controllers/adminController');

const originalFindById = IdentityVerification.findById;

function documentQuery(record) {
  return {
    select() { return this; },
    lean: async () => record,
  };
}

function createResponse() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    filePath: null,
    setHeader(name, value) { this.headers[name] = value; },
    status(code) { this.statusCode = code; return this; },
    json(body) { this.body = body; return this; },
    send(body) { this.body = body; return this; },
    sendFile(filePath) { this.filePath = filePath; return this; },
  };
}

test.afterEach(() => {
  IdentityVerification.findById = originalFindById;
});

test('admin document streaming decrypts encrypted files and verifies tags', async () => {
  await fs.mkdir(PRIVATE_DOC_DIR, { recursive: true });
  const filename = `encrypted-serve-${Date.now()}.pdf`;
  const filePath = path.join(PRIVATE_DOC_DIR, filename);
  const plaintext = Buffer.from('%PDF-1.7 private document');
  await fs.writeFile(filePath, encryptDocument(plaintext, process.env.DOCUMENT_ENCRYPTION_KEY));
  IdentityVerification.findById = () => documentQuery({
    secureDocumentReference: filename,
  });

  try {
    const res = createResponse();
    await streamVerificationDocument({ params: { id: 'verification-id' } }, res, error => {
      throw error;
    });

    assert.equal(res.statusCode, 200);
    assert.equal(res.headers['Cache-Control'], 'private, no-store');
    assert.equal(res.headers['Content-Type'], 'application/pdf');
    assert.deepEqual(res.body, plaintext);
  } finally {
    await fs.rm(filePath, { force: true });
  }
});

test('admin document streaming preserves access to legacy plaintext files', async () => {
  await fs.mkdir(PRIVATE_DOC_DIR, { recursive: true });
  const filename = `legacy-serve-${Date.now()}.pdf`;
  const filePath = path.join(PRIVATE_DOC_DIR, filename);
  const plaintext = Buffer.from('%PDF-1.7 legacy document');
  await fs.writeFile(filePath, plaintext);
  IdentityVerification.findById = () => documentQuery({
    secureDocumentReference: filename,
  });

  try {
    const res = createResponse();
    await streamVerificationDocument({ params: { id: 'verification-id' } }, res, error => {
      throw error;
    });

    assert.equal(res.filePath, filePath);
    assert.deepEqual(await fs.readFile(res.filePath), plaintext);
  } finally {
    await fs.rm(filePath, { force: true });
  }
});
