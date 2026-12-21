const cloudinary = require('cloudinary').v2;

function configureCloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error('Cloudinary credentials are missing in environment variables.');
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret
  });
}

function uploadBufferToCloudinary(buffer) {
  configureCloudinary();

  return new Promise(function (resolve, reject) {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: 'ecom-clothing-products' },
      function (error, result) {
        if (error) {
          return reject(error);
        }
        resolve(result.secure_url);
      }
    );

    uploadStream.end(buffer);
  });
}

module.exports = {
  uploadBufferToCloudinary: uploadBufferToCloudinary
};
