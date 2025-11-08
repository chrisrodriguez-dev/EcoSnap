const mongoose = require('mongoose');

const recycleSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    materialType: {
      type: String,
      trim: true,
    },
    recyclable: {
      type: String,
      enum: ['yes', 'no'],
      lowercase: true,
      default: 'yes',
      trim: true,
    },
    impactSummary: {
      type: String,
      trim: true,
    },
    preparation: {
      type: String,
      trim: true,
    },
    quantity: {
      type: Number,
      min: 0,
      default: 1,
    },
    pointsAwarded: {
      type: Number,
      default: 0,
      min: 0,
    },
    dropOffLocation: {
      type: String,
      trim: true,
    },
    recommendedLocation: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    photos: [
      {
        type: String,
        trim: true,
      },
    ],
    meta: {
      impactLevel: {
        type: String,
        enum: ['low', 'medium', 'high'],
        lowercase: true,
        trim: true,
      },
      size: {
        type: String,
        enum: ['small', 'medium', 'large'],
        lowercase: true,
        trim: true,
      },
      quantity: {
        type: Number,
        min: 1,
      },
      metrics: {
        treesSaved: Number,
        energyHours: Number,
        co2KgReduced: Number,
        co2GramsReduced: Number,
      },
    },
    aiResponse: {
      type: mongoose.Schema.Types.Mixed,
    },
    cloudinary: {
      assetId: String,
      publicId: String,
      secureUrl: String,
    },
    recycledAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Recycle', recycleSchema);
