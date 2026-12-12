
const cloudinary = require('../config/cloudinary');
const crypto = require('crypto');

const uploadProfileToCloudinary = (buffer, userId) => {
  return new Promise((resolve, reject) => {
    const publicId = crypto.randomUUID();

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: 'kaamconnect/profiles',
        public_id: publicId,
        resource_type: 'image',
        overwrite: false,
        unique_filename: false,
        transformation: [
          {
            width: 800,
            height: 800,
            crop: 'limit'
          },
          {
            quality: 'auto',
            fetch_format: 'auto'
          }
        ],
        tags: ['profile-image']
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          format: result.format,
          width: result.width,
          height: result.height
        });
      }
    );

    stream.end(buffer);
  });
};

const deleteCloudinaryImage = async (publicId) => {
  if (!publicId) return;

  const result = await cloudinary.uploader.destroy(publicId, {
    resource_type: 'image',
    invalidate: true
  });

  if (result.result !== 'ok' && result.result !== 'not found') {
    throw new Error('Unable to delete previous profile image');
  }

  return result;
};

module.exports = {uploadProfileToCloudinary,deleteCloudinaryImage};
