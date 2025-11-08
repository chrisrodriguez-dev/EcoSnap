"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const PROMPT =
  "Identify the item in the photo. Respond with 1-2 sentences that state " +
  "whether it is recyclable and the environmental impact of recycling it. " +
  "Format as: Recyclable? <yes/no + reason>. Impact: <impact statement>." +
  "Return this to me in JSON";

function getModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY missing from server/.env");
  }

  const genAI = new GoogleGenerativeAI(apiKey);
  return genAI.getGenerativeModel({
    model: process.env.GEMINI_MODEL_ID || "gemini-2.5-flash",
    generationConfig: {
      temperature: 0.35,
      maxOutputTokens: 2048,
    },
    safetySettings: [],
  });
}

async function classifyImage(imageBuffer, mimeType) {
  if (!imageBuffer) {
    throw new Error("imageBuffer is required");
  }

  const model = getModel();
  const imageBase64 = imageBuffer.toString("base64");

  const result = await model.generateContent([
    { text: PROMPT },
    {
      inlineData: {
        data: imageBase64,
        mimeType: mimeType || "application/octet-stream",
      },
    },
  ]);

  const parts =
    result.response?.candidates?.flatMap(
      (candidate) => candidate?.content?.parts ?? []
    ) ?? [];

  const text = parts
    .map((part) => part?.text?.trim?.())
    .filter(Boolean)
    .join(" ");

  if (!text) {
    throw new Error(
      `Gemini returned no text: ${JSON.stringify(result.response ?? {}, null, 2)}`
    );
  }

  return text;
}

module.exports = { classifyImage };
