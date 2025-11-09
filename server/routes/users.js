const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { v2: cloudinary } = require('cloudinary');
const User = require('../models/User');
const UserSession = require('../models/UserSession');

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

router.get('/leaderboard', async (_req, res) => {
  try {
    const users = await User.find({})
      .populate('recycles')
      .sort({ points: -1 })
      .lean();

    const leaderboard = users.map((doc) => {
      const { passwordHash, ...rest } = doc;
      return rest;
    });

    return res.json({ users: leaderboard });
  } catch (error) {
    console.error('Leaderboard fetch error:', error);
    return res.status(500).json({ message: 'Unable to fetch leaderboard.' });
  }
});

module.exports = router;
