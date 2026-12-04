const path = require("path");
const crypto = require("crypto");
let storage;
let cloudinary;

const hasCloudinaryConfig = [
    process.env.CLOUD_NAME,
    process.env.CLOUD_API_KEY,
    process.env.CLOUD_API_SECRET,
].every(Boolean);

if (hasCloudinaryConfig) {
    const cloudinaryModule = require("cloudinary");
    const multerStorageCloudinary = require("multer-storage-cloudinary");
    const CloudinaryStorage =
        multerStorageCloudinary.CloudinaryStorage || multerStorageCloudinary;

    cloudinaryModule.v2.config({
        cloud_name: process.env.CLOUD_NAME,
        api_key: process.env.CLOUD_API_KEY,
        api_secret: process.env.CLOUD_API_SECRET,
    });

    storage = new CloudinaryStorage({
        cloudinary: cloudinaryModule,
        params: {
            folder: "wanderlust_DEV",
            allowedFormats: ["png", "jpg", "jpeg"],
        },
    });
    cloudinary = cloudinaryModule.v2;
} else {
    const uploadDirectory = path.join(__dirname, "public", "uploads");

    storage = require("multer").diskStorage({
        destination: uploadDirectory,
        filename(req, file, callback) {
            callback(
                null,
                `${crypto.randomBytes(16).toString("hex")}${path.extname(file.originalname).toLowerCase()}`
            );
        },
    });
}

module.exports = {
    cloudinary,
    storage,
};