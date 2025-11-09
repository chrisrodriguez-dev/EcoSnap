const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');
const User = require('../models/User');
const UserSession = require('../models/UserSession');
const { getLevelStats, requirementForLevel, cumulativeRequirementForLevel } = require('../services/leveling');

const router = express.Router();

const DEFAULT_SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days
const configuredTtl = Number(process.env.SESSION_TTL_SECONDS);
const SESSION_TTL_SECONDS =
  Number.isFinite(configuredTtl) && configuredTtl > 0 ? configuredTtl : DEFAULT_SESSION_TTL_SECONDS;

const sanitizeUser = (userDoc) => {
  if (!userDoc) {
    return null;
  }
  const user = userDoc.toObject({ versionKey: false });
  delete user.passwordHash;
  return user;
};

const buildJwtSecret = () => process.env.JWT_SECRET || '';
const ensureCloudinaryConfigured = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  if (![CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET].every(Boolean)) {
    return null;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  return true;
};

const createSessionRecord = async (userId, token, req) => {
  const expiresAt = new Date(Date.now() + SESSION_TTL_SECONDS * 1000);
  await UserSession.create({
    user: userId,
    sessionToken: token,
    expiresAt,
    ipAddress: req.ip,
    userAgent: req.get('user-agent'),
  });
  return expiresAt;
};

const issueAuthPayload = async (user, req) => {
  const secret = buildJwtSecret();
  if (!secret) {
    throw new Error('JWT secret is not configured.');
  }

  const expiresIn = SESSION_TTL_SECONDS;
  const token = jwt.sign({ sub: user._id.toString() }, secret, { expiresIn });
  const expiresAt = await createSessionRecord(user._id, token, req);

  return {
    token,
    expiresAt,
    user: sanitizeUser(user),
  };
};

const handleMissingSecret = (res) =>
  res.status(500).json({ message: 'Authentication is unavailable. Please contact the administrator.' });

router.post('/register', async (req, res) => {
  if (!buildJwtSecret()) {
    return handleMissingSecret(res);
  }

  const { name, username, phoneNumber, university, password } = req.body || {};

  if (![name, username, phoneNumber, university, password].every(Boolean)) {
    return res.status(400).json({ message: 'name, username, phoneNumber, university, and password are required.' });
  }

  if (typeof password !== 'string' || password.length < 8) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long.' });
  }

  try {
    const normalizedUsername = username.trim().toLowerCase();
    const normalizedPhone = phoneNumber.trim();

    const existingUser = await User.findOne({
      $or: [{ username: normalizedUsername }, { phoneNumber: normalizedPhone }],
    });

    if (existingUser) {
      return res.status(409).json({ message: 'A user with that username or phone number already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await User.create({
      name: name.trim(),
      username: normalizedUsername,
      phoneNumber: normalizedPhone,
      university: university.trim(),
      passwordHash,
    });

    const authPayload = await issueAuthPayload(user, req);
    return res.status(201).json(authPayload);
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ message: 'Unable to register user.' });
  }
});

router.post('/login', async (req, res) => {
  if (!buildJwtSecret()) {
    return handleMissingSecret(res);
  }

  const { username, password } = req.body || {};

  if (!username || !password) {
    return res.status(400).json({ message: 'username and password are required.' });
  }

  try {
    const user = await User.findOne({ username: username.trim().toLowerCase() });

    const isValid = user && (await bcrypt.compare(password, user.passwordHash));
    if (!isValid) {
      return res.status(401).json({ message: 'Invalid credentials.' });
    }

    const authPayload = await issueAuthPayload(user, req);
    return res.json(authPayload);
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ message: 'Unable to log in.' });
  }
});

router.get('/user', async (req, res) => {
  const { userId } = req.query;
  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'A valid userId query parameter is required.' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    return res.json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ message: 'Unable to fetch user.' });
  }
});

router.get('/all', async (_req, res) => {
  try {
    const users = await User.find({}, 'name username profilePicture university points streak');
    const shaped = users.map((user) => ({
      _id: user._id,
      name: user.name,
      username: user.username,
      profilePicture: user.profilePicture || null,
      university: user.university || null,
      points: user.points || 0,
      streak: user.streak || 0,
    }));
    return res.json({ users: shaped });
  } catch (error) {
    console.error('Fetch all users error:', error);
    return res.status(500).json({ message: 'Unable to fetch users.' });
  }
});

router.get('/verify', async (req, res) => {
  if (!buildJwtSecret()) {
    return handleMissingSecret(res);
  }

  const token = req.query.token;
  if (!token) {
    return res.status(400).json({ message: 'token query parameter is required.' });
  }

  try {
    const payload = jwt.verify(token, buildJwtSecret());
    const session = await UserSession.findOne({
      sessionToken: token,
      revokedAt: { $exists: false },
      expiresAt: { $gt: new Date() },
    });

    if (!session) {
      return res.status(401).json({ valid: false, message: 'Session has expired or was revoked.' });
    }

    return res.json({ valid: true, userId: payload.sub });
  } catch (error) {
    return res.status(401).json({ valid: false, message: 'Invalid or expired token.' });
  }
});

router.post('/logout', async (req, res) => {
  const { token } = req.body || {};
  if (!token) {
    return res.status(400).json({ message: 'token is required.' });
  }

  try {
    const session = await UserSession.findOneAndUpdate(
      { sessionToken: token },
      { revokedAt: new Date() },
      { new: true }
    );

    if (!session) {
      return res.status(404).json({ message: 'Session not found.' });
    }

    return res.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return res.status(500).json({ message: 'Unable to log out.' });
  }
});

const uploadImageToCloudinary = async (imageBase64) => {
  if (!ensureCloudinaryConfigured()) {
    throw new Error('CLOUDINARY_CONFIGURATION_MISSING');
  }

  const normalizedImage = imageBase64.startsWith('data:image')
    ? imageBase64
    : `data:image/jpeg;base64,${imageBase64}`;

  const uploadResult = await cloudinary.uploader.upload(normalizedImage, {
    folder: process.env.CLOUDINARY_PROFILE_FOLDER || 'ecosnap/profile_pictures',
    overwrite: true,
  });

  return uploadResult?.secure_url || uploadResult?.url;
};

router.post('/profile-picture', async (req, res) => {
  const { userId, image } = req.body || {};

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'A valid userId is required.' });
  }

  if (!image || typeof image !== 'string') {
    return res.status(400).json({ message: 'image (base64 string) is required.' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const uploadUrl = await uploadImageToCloudinary(image.trim());

    if (!uploadUrl) {
      return res.status(502).json({ message: 'Failed to upload image.' });
    }

    user.profilePicture = uploadUrl;
    await user.save();

    return res.json({ user: sanitizeUser(user) });
  } catch (error) {
    console.error('Profile picture upload error:', error);
    const status = /CLOUDINARY_CONFIGURATION_MISSING/.test(error.message) ? 500 : 502;
    return res.status(status).json({ message: 'Unable to upload profile picture.' });
  }
});

// Individual users leaderboard (can filter by metric type)
router.get('/leaderboard', async (req, res) => {
  try {
    const { sortBy = 'points', limit = 100 } = req.query;

    // Validate sortBy parameter
    const validSortFields = ['points', 'itemsRecycled', 'co2KgReduced', 'level', 'streak'];
    const sortField = validSortFields.includes(sortBy) ? sortBy : 'points';

    const users = await User.find({})
      .select('-passwordHash')
      .sort({ [sortField]: -1 })
      .limit(parseInt(limit, 10) || 100)
      .lean();

    return res.json({
      users,
      sortBy: sortField
    });
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    return res.status(500).json({ message: 'Unable to fetch leaderboard.' });
  }
});

// School/University leaderboard - aggregates total points by school
router.get('/leaderboard/schools', async (req, res) => {
  try {
    const { sortBy = 'totalPoints', limit = 50 } = req.query;

    const schools = await User.aggregate([
      {
        $group: {
          _id: '$university',
          totalPoints: { $sum: '$points' },
          totalItems: { $sum: '$itemsRecycled' },
          totalCO2: { $sum: '$co2KgReduced' },
          userCount: { $sum: 1 },
          avgPoints: { $avg: '$points' },
          avgLevel: { $avg: '$level' },
          topUsers: {
            $push: {
              name: '$name',
              username: '$username',
              points: '$points',
              profilePicture: '$profilePicture'
            }
          }
        }
      },
      {
        $project: {
          _id: 0,
          university: '$_id',
          totalPoints: 1,
          totalItems: 1,
          totalCO2: { $round: ['$totalCO2', 2] },
          userCount: 1,
          avgPoints: { $round: ['$avgPoints', 2] },
          avgLevel: { $round: ['$avgLevel', 2] },
          topUsers: { $slice: ['$topUsers', 3] } // Top 3 users from each school
        }
      },
      {
        $sort: sortBy === 'totalItems'
          ? { totalItems: -1 }
          : sortBy === 'totalCO2'
          ? { totalCO2: -1 }
          : sortBy === 'userCount'
          ? { userCount: -1 }
          : sortBy === 'avgPoints'
          ? { avgPoints: -1 }
          : { totalPoints: -1 }
      },
      {
        $limit: parseInt(limit, 10) || 50
      }
    ]);

    return res.json({
      schools,
      sortBy
    });
  } catch (error) {
    console.error('School leaderboard fetch error:', error);
    return res.status(500).json({ message: 'Unable to fetch school leaderboard.' });
  }
});

// Get level information for a specific level
router.get('/level-info/:level', (req, res) => {
  const level = parseInt(req.params.level, 10);

  if (!Number.isFinite(level) || level < 1 || level > 100) {
    return res.status(400).json({ message: 'Level must be between 1 and 100.' });
  }

  const perLevelRequirement = requirementForLevel(level);
  const cumulativeRequirement = cumulativeRequirementForLevel(level);
  const nextLevelCumulative = cumulativeRequirementForLevel(level + 1);

  return res.json({
    level,
    perLevelRequirement,
    cumulativeRequirement,
    nextLevelRequirement: nextLevelCumulative,
  });
});

// Get level progression table
router.get('/level-progression', (req, res) => {
  const maxLevel = parseInt(req.query.maxLevel, 10) || 20;

  if (!Number.isFinite(maxLevel) || maxLevel < 1 || maxLevel > 100) {
    return res.status(400).json({ message: 'maxLevel must be between 1 and 100.' });
  }

  const progression = [];
  for (let i = 1; i <= maxLevel; i++) {
    progression.push({
      level: i,
      perLevel: requirementForLevel(i),
      cumulative: cumulativeRequirementForLevel(i),
    });
  }

  return res.json({ progression });
});

// Calculate what level a user would be at with given stats
router.post('/calculate-level', (req, res) => {
  const { points, items, co2Kg } = req.body || {};

  if (
    !Number.isFinite(Number(points)) ||
    !Number.isFinite(Number(items)) ||
    !Number.isFinite(Number(co2Kg))
  ) {
    return res.status(400).json({
      message: 'points, items, and co2Kg are required and must be numbers.',
    });
  }

  const stats = getLevelStats({
    points: Number(points),
    items: Number(items),
    co2Kg: Number(co2Kg),
  });

  return res.json(stats);
});

// Get user's level progress with detailed breakdown
router.get('/user/:userId/level-progress', async (req, res) => {
  const { userId } = req.params;

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    return res.status(400).json({ message: 'A valid userId is required.' });
  }

  try {
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const stats = getLevelStats({
      points: user.points || 0,
      items: user.itemsRecycled || 0,
      co2Kg: user.co2KgReduced || 0,
    });

    const currentTotals = {
      points: user.points || 0,
      items: user.itemsRecycled || 0,
      co2Kg: user.co2KgReduced || 0,
    };

    // Calculate progress percentage for each metric
    const progressToNext = {
      points: {
        current: currentTotals.points - stats.currentLevelFloor.points,
        needed: stats.nextLevelAt.points - stats.currentLevelFloor.points,
        percentage: Math.min(
          100,
          ((currentTotals.points - stats.currentLevelFloor.points) /
            (stats.nextLevelAt.points - stats.currentLevelFloor.points)) *
            100
        ),
      },
      items: {
        current: currentTotals.items - stats.currentLevelFloor.items,
        needed: stats.nextLevelAt.items - stats.currentLevelFloor.items,
        percentage: Math.min(
          100,
          ((currentTotals.items - stats.currentLevelFloor.items) /
            (stats.nextLevelAt.items - stats.currentLevelFloor.items)) *
            100
        ),
      },
      co2Kg: {
        current: currentTotals.co2Kg - stats.currentLevelFloor.co2Kg,
        needed: stats.nextLevelAt.co2Kg - stats.currentLevelFloor.co2Kg,
        percentage: Math.min(
          100,
          ((currentTotals.co2Kg - stats.currentLevelFloor.co2Kg) /
            (stats.nextLevelAt.co2Kg - stats.currentLevelFloor.co2Kg)) *
            100
        ),
      },
    };

    // Calculate how close to leveling up (minimum of all three percentages)
    const overallProgress = Math.min(
      progressToNext.points.percentage,
      progressToNext.items.percentage,
      progressToNext.co2Kg.percentage
    );

    return res.json({
      level: stats.level,
      currentTotals,
      nextLevelAt: stats.nextLevelAt,
      currentLevelFloor: stats.currentLevelFloor,
      progressToNext,
      overallProgress,
    });
  } catch (error) {
    console.error('Level progress error:', error);
    return res.status(500).json({ message: 'Unable to fetch level progress.' });
  }
});

module.exports = router;
