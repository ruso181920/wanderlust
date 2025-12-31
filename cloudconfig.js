const cloudinary = require('cloudinary');
const msc = require('multer-storage-cloudinary');

// Configure the v2 instance
cloudinary.v2.config({
    cloud_name: process.env.CLOUD_NAME,
    api_key: process.env.CLOUD_API_KEY,
    api_secret: process.env.CLOUD_API_SECRET,
});

// Support both export shapes: older versions export the constructor as
// `module.exports = CloudinaryStorage` while newer versions export
// an object with `{ CloudinaryStorage }`.
const CloudinaryStorage = msc.CloudinaryStorage || msc;

// Pass the full cloudinary module (so multer-storage-cloudinary can access `.v2`)
const storage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: 'wanderlust_DEV',
    allowedFormats: ['png', 'jpg', 'jpeg'],
  },
});

module.exports = {
  cloudinary: cloudinary.v2,
  storage,
};