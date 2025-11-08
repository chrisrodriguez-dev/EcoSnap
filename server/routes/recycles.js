const express = require('express');
const mongoose = require('mongoose');
const User = require('../models/User');
const Recycle = require('../models/Recycle');

const router = express.Router();

router.post('/', async (req, res) => {
  const { userId, photo } = req.body || {};

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'A valid userId is required.' });
  }

  if (!photo || typeof photo !== 'string') {
    return res.status(400).json({ message: 'photo is required.' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const recycle = await Recycle.create({
      user: user._id,
      materialType: 'unknown',
      quantity: 0,
      pointsAwarded: 0,
      dropOffLocation: '',
      notes: '',
      photos: [photo],
      recycledAt: new Date(),
    });

    user.recycles.push(recycle._id);
    await user.save();

    return res.status(201).json({ recycle });
  } catch (error) {
    console.error('Create recycle error:', error);
    return res.status(500).json({ message: 'Unable to create recycle.' });
  }
});

module.exports = router;
