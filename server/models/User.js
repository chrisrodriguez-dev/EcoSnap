const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    phoneNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    university: {
      type: String,
      required: true,
      trim: true,
    },
    points: {
      type: Number,
      default: 0,
      min: 0,
    },
    itemsRecycled: {
      type: Number,
      default: 0,
      min: 0,
    },
    co2KgReduced: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 1,
      min: 1,
    },
    nextLevelAt: {
      points: { type: Number, default: 600, min: 0 },
      items: { type: Number, default: 5, min: 0 },
      co2Kg: { type: Number, default: 0.8, min: 0 },
    },
    profilePicture: {
      type: String,
      trim: true,
    },
    recycles: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Recycle',
      },
    ],
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
