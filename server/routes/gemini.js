"use strict";

const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const { v2: cloudinary } = require("cloudinary");
const { classifyImage } = require("../services/geminiClassifier");
const { getLevelStats } = require("../services/leveling");
const User = require("../models/User");
const Recycle = require("../models/Recycle");
const Challenge = require("../models/Challenge");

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

    const aiMeta = details?.meta || {};
    const aiMetrics = aiMeta.metrics || details?.metrics || {};
    const aiQuantity = aiMeta.quantity ?? details?.quantity;
    const inferredQuantity =
      Number.isFinite(Number(quantity)) && Number(quantity) > 0
        ? Number(quantity)
        : Number(aiQuantity) || 1;
    const co2KgDelta =
      typeof aiMetrics.co2KgReduced === "number"
        ? aiMetrics.co2KgReduced
        : typeof aiMetrics.co2GramsReduced === "number"
        ? aiMetrics.co2GramsReduced / 1000
        : typeof details?.co2KgReduced === "number"
        ? details.co2KgReduced
        : 0;

    const defaultNotes =
      notes ||
      details?.meta?.recyclabilityImpact ||
      details?.recyclabilityImpact ||
      summary;

    res.json({
      summary,
      preprocessingTip,
      location,
      recyclable,
      points,
      details,
      imageUrl: uploadResult?.secure_url,
      assetId: uploadResult?.asset_id,
      materialType: materialType || "unknown",
      quantity: inferredQuantity,
      dropOffLocation: dropOffLocation || "",
      notes: defaultNotes,
      co2KgDelta,
      aiResponse: classification,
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

router.post("/recycle/confirm", async (req, res) => {
  const {
    userId,
    materialType,
    quantity,
    dropOffLocation,
    notes,
    imageUrl,
    points,
    summary,
    location,
    recyclable,
    details,
    co2KgDelta,
    preprocessingTip,
    aiResponse,
  } = req.body || {};
  console.log(req.body);

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res
      .status(400)
      .json({ error: "A valid userId is required to confirm recycle." });
  }

  if (
    recyclable.toLowerCase() !== "yes"
  ) {
    return res.status(400).json({
      error: "This item is not marked as recyclable and cannot be logged.",
    });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ error: "User not found." });
    }

    const aiMeta = details?.meta || {};
    const aiMetrics = aiMeta.metrics || details?.metrics || {};
    const aiQuantity = aiMeta.quantity ?? details?.quantity;
    const inferredQuantity =
      Number.isFinite(Number(quantity)) && Number(quantity) > 0
        ? Number(quantity)
        : Number(aiQuantity) || 1;
    const sanitizedPoints = Number.isFinite(Number(points))
      ? Number(points)
      : 0;
    const sanitizedCo2 =
      typeof co2KgDelta === "number"
        ? co2KgDelta
        : typeof aiMetrics.co2KgReduced === "number"
        ? aiMetrics.co2KgReduced
        : typeof aiMetrics.co2GramsReduced === "number"
        ? aiMetrics.co2GramsReduced / 1000
        : typeof details?.co2KgReduced === "number"
        ? details.co2KgReduced
        : 0;
    const fallbackNotes =
      notes ||
      details?.meta?.recyclabilityImpact ||
      details?.recyclabilityImpact ||
      summary;

    const recycleDoc = await Recycle.create({
      user: user._id,
      materialType: materialType || "unknown",
      recyclable,
      impactSummary: summary,
      preparation: preprocessingTip,
      quantity: inferredQuantity,
      pointsAwarded: sanitizedPoints,
      dropOffLocation: dropOffLocation || "",
      recommendedLocation: location || "",
      notes: fallbackNotes,
      photos: imageUrl ? [imageUrl] : [],
      meta: {
        impactLevel: aiMeta.impactLevel || details?.impactLevel || null,
        size: aiMeta.size || details?.size || null,
        quantity:
          Number(aiMeta.quantity ?? details?.quantity ?? inferredQuantity) || 1,
        metrics: {
          treesSaved:
            aiMetrics.treesSaved ??
            aiMetrics.trees_saved ??
            details?.treesSaved ??
            null,
          energyHours:
            aiMetrics.energyHours ??
            aiMetrics.energy_hours ??
            details?.energyHours ??
            null,
          co2KgReduced:
            aiMetrics.co2KgReduced ??
            aiMetrics.co2kg ??
            aiMetrics.co2 ??
            details?.co2KgReduced ??
            null,
          co2GramsReduced:
            aiMetrics.co2GramsReduced ??
            aiMetrics.co2grams ??
            aiMetrics.co2Grams ??
            (typeof aiMetrics.co2KgReduced === "number"
              ? aiMetrics.co2KgReduced * 1000
              : typeof details?.co2KgReduced === "number"
              ? details.co2KgReduced * 1000
              : null),
        },
      },
      aiResponse: aiResponse || details || null,
      cloudinary: {
        assetId: null,
        publicId: null,
        secureUrl: imageUrl || null,
      },
      recycledAt: new Date(),
    });

    user.recycles.push(recycleDoc._id);
    const updatedPoints = (user.points || 0) + sanitizedPoints;
    const updatedItems = (user.itemsRecycled || 0) + inferredQuantity;
    const updatedCo2 = (user.co2KgReduced || 0) + sanitizedCo2;
    const { level: newLevel, nextLevelAt, currentLevelFloor } = getLevelStats({
      points: updatedPoints,
      items: updatedItems,
      co2Kg: updatedCo2,
    });

    user.points = updatedPoints;
    user.itemsRecycled = updatedItems;
    user.co2KgReduced = updatedCo2;
    user.level = newLevel;
    user.nextLevelAt = nextLevelAt;

    const today = new Date();
    const todayKey = today.toISOString().split("T")[0];
    const yesterday = new Date(today);
    yesterday.setDate(today.getDate() - 1);
    const yesterdayKey = yesterday.toISOString().split("T")[0];

    // Initialize streakDates if undefined
    const streakDates = Array.isArray(user.streakDates)
      ? [...user.streakDates]
      : [];

    // Initialize streak if undefined or null
    let streak = typeof user.streak === 'number' ? user.streak : 0;
    let streakIncreased = false;

    // Only update streak if user hasn't recycled today yet
    if (!streakDates.includes(todayKey)) {
      streakIncreased = true;
      // Check if this continues a streak from yesterday
      if (streakDates.length === 0 || streakDates.includes(yesterdayKey)) {
        // First time ever OR continuing from yesterday
        streak += 1;
      } else {
        // Streak was broken, restart at 1
        streak = 1;
      }
      streakDates.push(todayKey);
    }

    user.streak = streak;
    user.streakDates = streakDates;

    await user.save();

    const completedChallenge = await markChallengeCompletion(user._id);

    res.json({
      recycleId: recycleDoc._id,
      points: sanitizedPoints,
      streak,
      streakIncreased,
      challengeCompleted: completedChallenge
        ? { _id: completedChallenge._id, type: completedChallenge.type }
        : null,
      levelProgress: {
        level: newLevel,
        totals: {
          points: updatedPoints,
          items: updatedItems,
          co2Kg: updatedCo2,
        },
        nextLevelAt,
        currentLevelFloor,
      },
      details: {
        itemName: details?.itemName || materialType || "Item",
        metrics: {
          co2GramsReduced: sanitizedCo2 * 1000,
          co2KgReduced: sanitizedCo2,
        },
      },
    });
  } catch (error) {
    console.error("Recycle confirmation failed:", error);
    res.status(500).json({
      error: "Unable to confirm recycle.",
      details:
        process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

const markChallengeCompletion = async (userId) => {
  const now = new Date();
  const userObjectId = new mongoose.Types.ObjectId(userId);

  const universal = await Challenge.findOne({
    type: "universal",
    expiresAt: { $gt: now },
    completedUsers: { $ne: userObjectId },
  }).sort({ createdAt: 1 });

  if (
    universal &&
    !universal.completedUsers.some(
      (id) => id.toString() === userId.toString()
    )
  ) {
    universal.completedUsers.push(userObjectId);
    await universal.save();
    return universal;
  }

  const direct = await Challenge.findOne({
    type: "fromUser",
    recipient: userId,
    completed: false,
    expiresAt: { $gt: now },
  }).sort({ createdAt: 1 });

  if (direct) {
    await Challenge.deleteOne({ _id: direct._id });
    return direct;
  }

  return null;
};

module.exports = router;
