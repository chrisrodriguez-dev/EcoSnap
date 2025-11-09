const express = require('express');
const mongoose = require('mongoose');
const Challenge = require('../models/Challenge');
const User = require('../models/User');

const router = express.Router();

const ONE_HOUR_MS = 60 * 60 * 1000;

const normalizeId = (value) => {
  if (!value) return null;
  if (typeof value === 'object' && value._id) {
    return value._id.toString();
  }
  return value.toString();
};

const buildChallengePayload = (challenge, userId) => {
  if (!challenge) {
    return null;
  }
  const plain = challenge.toObject({ virtuals: false });
  return {
    _id: plain._id,
    type: plain.type,
    creator: plain.creator
      ? {
          _id: plain.creator._id,
          name: plain.creator.name,
          username: plain.creator.username,
        }
      : null,
    recipient: plain.recipient
      ? {
          _id: plain.recipient._id,
          name: plain.recipient.name,
          username: plain.recipient.username,
        }
      : null,
    expiresAt: plain.expiresAt,
    createdAt: plain.createdAt,
    completed: plain.completed,
    completedUsers: plain.completedUsers?.map((user) =>
      typeof user === 'object'
        ? { _id: user._id, name: user.name, username: user.username }
        : user
    ),
    isCompletedByUser:
      plain.type === 'universal'
        ? plain.completedUsers?.some(
            (id) => normalizeId(id) === userId?.toString()
          )
        : plain.completed,
  };
};

const hasCompletedUniversal = (challenge, userId) => {
  if (!challenge || !Array.isArray(challenge.completedUsers)) {
    return false;
  }
  return challenge.completedUsers.some(
    (entry) => normalizeId(entry) === userId.toString()
  );
};

router.post('/universal', async (req, res) => {
  const { creator } = req.body || {};

  try {
    if (creator && !mongoose.Types.ObjectId.isValid(creator)) {
      return res.status(400).json({ message: 'Invalid creator id.' });
    }

    const payload = {
      type: 'universal',
      creator: creator || undefined,
      expiresAt: new Date(Date.now() + ONE_HOUR_MS),
      completedUsers: [],
      completed: false,
    };

    const challenge = await Challenge.create(payload);
    res.status(201).json({ challenge });
  } catch (error) {
    console.error('Create universal challenge failed:', error);
    res.status(500).json({ message: 'Unable to create challenge.' });
  }
});

router.post('/direct', async (req, res) => {
  const { creator, recipient } = req.body || {};

  if (!creator || !recipient) {
    return res
      .status(400)
      .json({ message: 'creator and recipient are required.' });
  }

  if (
    !mongoose.Types.ObjectId.isValid(creator) ||
    !mongoose.Types.ObjectId.isValid(recipient)
  ) {
    return res.status(400).json({ message: 'Invalid creator or recipient id.' });
  }

  try {
    const challenge = await Challenge.create({
      type: 'fromUser',
      creator,
      recipient,
      expiresAt: new Date(Date.now() + ONE_HOUR_MS),
      completedUsers: [],
      completed: false,
    });

    res.status(201).json({ challenge });
  } catch (error) {
    console.error('Create direct challenge failed:', error);
    res.status(500).json({ message: 'Unable to create challenge.' });
  }
});

router.get('/active', async (req, res) => {
  const { userId } = req.query || {};

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'A valid userId is required.' });
  }

  try {
    const now = new Date();
    await Challenge.deleteMany({ expiresAt: { $lte: now } });
    const userObjectId = new mongoose.Types.ObjectId(userId);

    const universal = await Challenge.findOne({
      type: 'universal',
      expiresAt: { $gt: now },
      completedUsers: { $ne: userObjectId },
    })
      .populate('creator', 'name username')
      .populate('completedUsers', 'name username')
      .sort({ createdAt: 1 });

    if (universal && !hasCompletedUniversal(universal, userId)) {
      return res.json({
        challenge: buildChallengePayload(universal, userId),
      });
    }

    const direct = await Challenge.findOne({
      type: 'fromUser',
      recipient: userId,
      completed: false,
      expiresAt: { $gt: now },
    })
      .populate('creator', 'name username')
      .populate('recipient', 'name username')
      .sort({ createdAt: 1 });

    if (direct) {
      return res.json({
        challenge: buildChallengePayload(direct, userId),
      });
    }

    return res.json({ challenge: null });
  } catch (error) {
    console.error('Fetch active challenge failed:', error);
    res.status(500).json({ message: 'Unable to fetch challenge.' });
  }
});

router.get('/universal/exists', async (_req, res) => {
  try {
    const now = new Date();
    await Challenge.deleteMany({ type: 'universal', expiresAt: { $lte: now } });
    const exists = await Challenge.exists({
      type: 'universal',
      expiresAt: { $gt: now },
    });
    return res.json({ exists: Boolean(exists) });
  } catch (error) {
    console.error('Check universal challenge failed:', error);
    return res.status(500).json({ message: 'Unable to check universal challenges.' });
  }
});

module.exports = router;
