"use strict";

const fs = require("fs");
const path = require("path");
const { classifyImage } = require("../services/geminiClassifier");
async function run() {
  const imagePath = process.argv[2];
  if (!imagePath) {
    console.error("Usage: node scripts/testGemini.js <path-to-image>");
    process.exit(1);
  }
  const absoluteImagePath = path.resolve(process.cwd(), imagePath);
  if (!fs.existsSync(absoluteImagePath)) {
    console.error(`Image not found at: ${absoluteImagePath}`);
    process.exit(1);
  }
  const imageBuffer = fs.readFileSync(absoluteImagePath);
  const mimeType = inferMimeType(absoluteImagePath);
  try {
    const summary = await classifyImage(imageBuffer, mimeType);
    console.log(summary);
  } catch (error) {
    console.error("Gemini request failed:", error.message ?? error);
    if (error.response) {
      console.error("Details:", JSON.stringify(error.response, null, 2));
    }
    process.exit(1);
  }
}
function inferMimeType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  switch (ext) {
    case ".jpg":
    case ".jpeg":
      return "image/jpeg";
    case ".png":
      return "image/png";
    case ".webp":
      return "image/webp";
    default:
      return "application/octet-stream";
  }
}
run();
