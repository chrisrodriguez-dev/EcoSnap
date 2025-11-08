const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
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

module.exports = router;
