require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const userRoutes = require('./routes/users');
const geminiRoutes = require('./routes/gemini');
const challengeRoutes = require('./routes/challenges');
const thonRoutes = require('./routes/thons');

const app = express();
const PORT = process.env.PORT || 3000;

const buildMongoUri = () => {
  if (process.env.MONGO_URI) {
    return process.env.MONGO_URI;
  }

  const user = process.env.MONGO_USER;
  const password = process.env.MONGO_PASSWORD;
  const host = process.env.MONGO_HOST || 'localhost:27017';
  const dbName = process.env.MONGO_DB || 'ecosnap';

  const auth = user && password ? `${encodeURIComponent(user)}:${encodeURIComponent(password)}@` : '';
  return `mongodb+srv://${auth}${host}/?appName=${dbName}`;
};

const connectToDatabase = async () => {
  const mongoUri = buildMongoUri();

  if (!mongoUri) {
    throw new Error('MongoDB connection string is missing. Check your .env file.');
  }

  await mongoose.connect(mongoUri, {
    serverSelectionTimeoutMS: 5000,
  });
};

app.use(cors({
  origin: process.env.CLIENT_ORIGIN || true,
  credentials: true,
}));
app.use(express.json());

app.use('/api/users', userRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/thons', thonRoutes);
app.use('/api', geminiRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

connectToDatabase()
  .then(() => {
    console.log('Connected to MongoDB');
    app.listen(PORT, () => {
      console.log(`EcoSnap API listening on port ${PORT}`);
    });
  })
  .catch((error) => {
    console.error('Failed to connect to MongoDB', error);
    process.exit(1);
  });
