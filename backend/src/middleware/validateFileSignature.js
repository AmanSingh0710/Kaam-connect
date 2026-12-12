
const { fileTypeFromBuffer } = require('file-type');

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp'
]);

const ALLOWED_DOCUMENT_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'application/pdf'
]);

const validateFileSignature = (allowedTypes) => {
  return async (req, res, next) => {
    try {
      if (!req.file?.buffer) {
        return res.status(400).json({
          success: false,
          message: 'File is required'
        });
      }

      const detected = await fileTypeFromBuffer(req.file.buffer);

      if (!detected || !allowedTypes.has(detected.mime)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or unsupported file content'
        });
      }

      if (detected.mime !== req.file.mimetype) {
        return res.status(400).json({
          success: false,
          message: 'File content does not match its declared type'
        });
      }

      req.file.detectedMimeType = detected.mime;

      next();
    } catch (error) {
      next(error);
    }
  };
};

module.exports = {
  validateProfileImage: validateFileSignature(ALLOWED_IMAGE_TYPES),
  validateIdentityDocument: validateFileSignature(ALLOWED_DOCUMENT_TYPES)
};
