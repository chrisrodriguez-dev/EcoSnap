"use strict";

const path = require("path");
const dotenv = require("dotenv");
const { GoogleGenerativeAI } = require("@google/generative-ai");

dotenv.config({ path: path.resolve(__dirname, "..", ".env") });

const PROMPT = `You are an expert recycling assistant. Analyze the photo and respond **only** with a valid JSON that matches this schema with < 3000 tokens:
{
  "itemName": "A brief name/description of the item(s) in the photo (e.g., 'Plastic Water Bottle', 'Cardboard Box', 'Aluminum Can').",
  "recyclable": "yes" | "no",
  "impact": "<=2 sentences AND must contain at least one numeric claim (trees saved, CO2 avoided, energy hours, etc.), e.g., 'You saved 0.005 trees and enough energy to charge a phone for 15 hours.'",
  "preparation": "1-2 sentences telling the user how to prep the waste before recycling.",
  "location": "Where the item should be taken (e.g., 'Mixed recycling bin', 'Electronics drop-off', 'Landfill').",
  "meta": {
    "impactLevel": "low | medium | high",
    "size": "small | medium | large",
    "quantity": <integer count of similar items (minimum 1)>,
    "metrics": {
      "treesSaved": <number or null>,
      "energyHours": <number or null>,
      "co2GramsReduced": <number or null>
    }
  }
}
Guidelines:
- Estimate quantity conservatively and never return 0. Use 1 when unsure.
- size describes each individual item (utensils/caps = small, shoebox/bottles = medium, appliances/furniture = large).
- impactLevel reflects the environmental benefit (low/medium/high).
- preparation must name the exact prep steps or state that none are needed.
- If you lack reliable data for a metric, set it to null but still produce a numeric comparison in the impact sentence using the closest estimate.
- Always return both kilograms and grams for CO₂ (e.g., 0.12 kg and 120 g).
- Respond with JSON only (no prose, no markdown fences).`;

const IMPACT_BASE_POINTS = {
  low: 50,
  medium: 120,
  high: 300,
};

const SIZE_MULTIPLIER = {
  small: 1,
  medium: 1.8,
  large: 3.5,
};

const sanitizeCategory = (value, allowed, fallback) => {
  if (typeof value !== "string") return fallback;
  const normalized = value.trim().toLowerCase();
  return allowed.includes(normalized) ? normalized : fallback;
};

const normalizeQuantity = (rawQuantity) => {
  const parsed = Number(rawQuantity);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 1;
  }
  const rounded = Math.round(parsed);
  const fullCredit = Math.min(rounded, 10);
  const reducedCredit = Math.max(rounded - 10, 0) * 0.5;
  return fullCredit + reducedCredit;
};

const calculatePoints = ({ impactLevel, size, quantity }) => {
  const safeImpact = sanitizeCategory(
    impactLevel,
    ["low", "medium", "high"],
    "medium"
  );
  const safeSize = sanitizeCategory(
    size,
    ["small", "medium", "large"],
    "medium"
  );
  const base = IMPACT_BASE_POINTS[safeImpact];
  const multiplier = SIZE_MULTIPLIER[safeSize];
  const quantityFactor = normalizeQuantity(quantity);
  return Math.max(25, Math.round(base * multiplier * quantityFactor));
};

const extractStructuredData = (text) => {
  if (!text) return null;
  const sanitized = text.replace(/```(?:json)?|```/gi, "").trim();
  const firstBrace = sanitized.indexOf("{");
  const lastBrace = sanitized.lastIndexOf("}");
  if (firstBrace === -1 || lastBrace === -1 || lastBrace <= firstBrace) {
    return null;
  }
  const jsonCandidate = sanitized.slice(firstBrace, lastBrace + 1);
  try {
    return JSON.parse(jsonCandidate);
  } catch (error) {
    console.warn("Failed to parse Gemini JSON:", error);
    return null;
  }
};

const toNumber = (value) => {
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const buildQuantSummary = (structured, fallbackText) => {
  const metricsSource = structured?.meta?.metrics || structured?.metrics || structured || {};
  const treesSaved = toNumber(metricsSource.treesSaved ?? structured?.treesSaved);
  const energyHours = toNumber(metricsSource.energyHours ?? structured?.energyHours);
  const co2KgReduced = toNumber(
    metricsSource.co2KgReduced ?? metricsSource.co2kg ?? structured?.co2KgReduced
  );

  const summaryText =
    typeof structured?.impact === "string" && structured.impact.trim()
      ? structured.impact.trim()
      : null;

  const hasNumbers = summaryText ? /\d/.test(summaryText) : false;

  if (summaryText && hasNumbers) {
    return summaryText;
  }

  const parts = [];
  if (treesSaved !== null) {
    parts.push(`saved about ${treesSaved.toFixed(3)} trees`);
  }
  if (energyHours !== null) {
    parts.push(`saved enough energy to charge a phone for ${energyHours.toFixed(1)} hours`);
  }
  if (co2KgReduced !== null) {
    parts.push(`kept roughly ${co2KgReduced.toFixed(2)} kg of CO₂ out of the air`);
  }

  if (parts.length > 0) {
    const firstSentence = `You ${parts.slice(0, 2).join(" and ")}.`;
    if (summaryText) {
      return `${firstSentence} ${summaryText}`.trim();
    }
    return firstSentence;
  }

  return summaryText || fallbackText;
};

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
      maxOutputTokens: 3000,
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

  const structured = extractStructuredData(text) || {};
  const summary = buildQuantSummary(structured, text);
  const preprocessingTip =
    typeof structured.preparation === "string" && structured.preparation.trim()
      ? structured.preparation.trim()
      : "No preprocessing needed.";
  const impactLevel = structured?.meta?.impactLevel || structured.impactLevel;
  const size = structured?.meta?.size || structured.size;
  const quantity = structured?.meta?.quantity ?? structured.quantity;
  const location =
    typeof structured.location === "string" && structured.location.trim()
      ? structured.location.trim()
      : "General recycling bin";
  const recyclable =
    typeof structured.recyclable === "string" && structured.recyclable.trim()
      ? structured.recyclable.trim().toLowerCase()
      : "yes";
  const points = calculatePoints({ impactLevel, size, quantity });

  return {
    summary,
    preprocessingTip,
    location,
    recyclable,
    details: structured,
    points,
    rawText: text,
  };
}

module.exports = { classifyImage };
