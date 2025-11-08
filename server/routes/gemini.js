"use strict";

const express = require("express");
const multer = require("multer");
const { classifyImage } = require("../services/geminiClassifier");

const upload = multer({
  limits: {
    fileSize: parseInt(process.env.UPLOAD_LIMIT_BYTES || "5242880", 10), // default 5 MB
  },
});

const router = express.Router();

router.post("/recycle-check", upload.single("photo"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "Image file field 'photo' is required." });
  }

  try {
    const summary = await classifyImage(req.file.buffer, req.file.mimetype);
    res.json({ summary });
  } catch (error) {
    console.error("Gemini classification failed:", error);
    res.status(502).json({
      error: "Unable to classify image at this time.",
      details: process.env.NODE_ENV === "development" ? error.message : undefined,
    });
  }
});

module.exports = router;
