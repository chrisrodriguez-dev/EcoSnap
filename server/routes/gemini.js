"use strict";

const express = require("express");
const multer = require("multer");
const { v2: cloudinary } = require("cloudinary");
const { classifyImage } = require("../services/geminiClassifier");

const upload = multer({
  limits: {
    fileSize: parseInt(process.env.UPLOAD_LIMIT_BYTES || "5242880", 10), // default 5 MB
  },
});

const router = express.Router();

let cloudinaryConfigured = false;
const ensureCloudinaryConfigured = () => {
  if (cloudinaryConfigured) {
    return true;
  }

  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } =
    process.env;
  if (
    !CLOUDINARY_CLOUD_NAME ||
    !CLOUDINARY_API_KEY ||
    !CLOUDINARY_API_SECRET
  ) {
    console.error("Cloudinary environment variables are missing.");
    return false;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  cloudinaryConfigured = true;
  return true;
};

const uploadBufferToCloudinary = (buffer, mimetype) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder:
          process.env.CLOUDINARY_RECYCLE_FOLDER || "ecosnap/recycle-checks",
        resource_type: "image",
        format: mimetype?.split("/")[1],
      },
      (error, result) => {
        if (error) {
          return reject(error);
        }
        resolve(result);
      }
    );

    uploadStream.end(buffer);
  });

router.post("/recycle-check", upload.single("photo"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Image file field 'photo' is required." });
  }

  try {
    if (!ensureCloudinaryConfigured()) {
      return res.status(500).json({ error: "Image upload service is unavailable." });
    }

    const uploadResult = await uploadBufferToCloudinary(req.file.buffer, req.file.mimetype);
    const summary = await classifyImage(req.file.buffer, req.file.mimetype);

    res.json({
      summary,
      imageUrl: uploadResult?.secure_url,
      assetId: uploadResult?.asset_id,
    });
  } catch (error) {
    console.error("Gemini classification failed:", error);
    res.status(502).json({
      error: "Unable to classify image at this time.",
      details: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;
