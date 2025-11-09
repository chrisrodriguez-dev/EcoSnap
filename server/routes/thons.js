const express = require('express');
const mongoose = require('mongoose');
const Thon = require('../models/Thon');

const router = express.Router();

router.post('/', async (req, res) => {
  const { name, host, endDate } = req.body || {};

  if (!name || !host || !endDate) {
    return res.status(400).json({ message: 'name, host, and endDate are required.' });
  }

  if (!mongoose.Types.ObjectId.isValid(host)) {
    return res.status(400).json({ message: 'Invalid host id.' });
  }

  try {
    const thon = await Thon.create({
      name: name.trim(),
      host,
      endDate,
      participants: [host],
    });
    res.status(201).json({ thon });
  } catch (error) {
    console.error('Create recyclathon failed:', error);
    res.status(500).json({ message: 'Unable to create recyclathon.' });
  }
});

router.post('/:id/join', async (req, res) => {
  const { id } = req.params;
  const { userId } = req.body || {};

  if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'Invalid recyclathon or user id.' });
  }

  try {
    const thon = await Thon.findById(id);
    if (!thon) {
      return res.status(404).json({ message: 'Recyclathon not found.' });
    }

    if (new Date(thon.endDate).getTime() <= Date.now()) {
      await thon.remove();
      return res.status(400).json({ message: 'Recyclathon has ended.' });
    }

    if (!thon.participants.some((participant) => participant.toString() === userId)) {
      thon.participants.push(userId);
      await thon.save();
    }

    res.json({ thon });
  } catch (error) {
    console.error('Join recyclathon failed:', error);
    res.status(500).json({ message: 'Unable to join recyclathon.' });
  }
});

router.post('/:id/end', async (req, res) => {
  const { id } = req.params;

  if (!mongoose.Types.ObjectId.isValid(id)) {
    return res.status(400).json({ message: 'Invalid recyclathon id.' });
  }

  try {
    const thon = await Thon.findById(id);
    if (!thon) {
      return res.status(404).json({ message: 'Recyclathon not found.' });
    }

    await thon.remove();
    res.json({ success: true });
  } catch (error) {
    console.error('End recyclathon failed:', error);
    res.status(500).json({ message: 'Unable to end recyclathon.' });
  }
});

router.get('/', async (_req, res) => {
  try {
    const thons = await Thon.find({ endDate: { $gt: new Date() } })
      .populate('host', 'name username')
      .populate('participants', 'name username')
      .sort({ endDate: 1 });
    res.json({ thons });
  } catch (error) {
    console.error('Fetch recyclathons failed:', error);
    res.status(500).json({ message: 'Unable to fetch recyclathons.' });
  }
});

router.delete('/expired', async (_req, res) => {
  try {
    await Thon.deleteMany({ endDate: { $lte: new Date() } });
    res.json({ success: true });
  } catch (error) {
    console.error('Delete expired recyclathons failed:', error);
    res.status(500).json({ message: 'Unable to delete expired recyclathons.' });
  }
});

module.exports = router;
