"use strict";

const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const { v2: cloudinary } = require("cloudinary");
const { classifyImage } = require("../services/geminiClassifier");
const User = require("../models/User");
const Recycle = require("../models/Recycle");

const upload = multer({
  limits: {
    fileSize: parseInt(process.env.UPLOAD_LIMIT_BYTES || "5242880", 10),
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
    return res
      .status(400)
      .json({ error: "Image file field 'photo' is required." });
  }

  const { userId, materialType, quantity, dropOffLocation, notes } =
    req.body || {};

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res
      .status(400)
      .json({ error: "A valid userId field is required to log activity." });
  }

  try {
    if (!ensureCloudinaryConfigured()) {
      return res
        .status(500)
        .json({ error: "Image upload service is unavailable." });
    }

    const [user, uploadResult] = await Promise.all([
      User.findById(userId),
      uploadBufferToCloudinary(req.file.buffer, req.file.mimetype),
    ]);

    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const classification = await classifyImage(
      req.file.buffer,
      req.file.mimetype
    );

    const {
      summary,
      preprocessingTip,
      location,
      recyclable,
      details,
      points,
    } = classification;

    const recycleDoc = await Recycle.create({
      user: user._id,
      materialType: materialType || "unknown",
      quantity: Number.isFinite(Number(quantity)) ? Number(quantity) : 1,
      pointsAwarded: points,
      dropOffLocation: dropOffLocation || location || "",
      notes:
        notes || details?.meta?.recyclabilityImpact || details?.recyclabilityImpact || summary,
      photos: uploadResult?.secure_url ? [uploadResult.secure_url] : [],
      recycledAt: new Date(),
    });

    user.recycles.push(recycleDoc._id);
    user.points = (user.points || 0) + points;
    await user.save();

    res.json({
      summary,
      preprocessingTip,
      location,
      recyclable,
      points,
      details,
      imageUrl: uploadResult?.secure_url,
      assetId: uploadResult?.asset_id,
      recycleId: recycleDoc._id,
    });
  } catch (error) {
    console.error("Gemini classification failed:", error);
    res.status(502).json({
      error: "Unable to classify image at this time.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;
