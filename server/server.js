// EXPRESS: entry point of the backend.
require('dotenv').config(); // loads variables from .env into process.env

const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const requireUser = require('./middleware/requireUser');
const authRoutes = require('./routes/auth');
const rideRoutes = require('./routes/rides');
const requestRoutes = require('./routes/requests');
const activityRoutes = require('./routes/activity');

const app = express();

// ---------- Middleware (runs on every request, in order) ----------

// CORS: allow the React dev server (a different origin/port) to call this API
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173' }));

// Parse JSON request bodies into req.body
app.use(express.json());

// Tiny request logger, handy to show in the demo terminal
app.use((req, res, next) => {
  console.log(`${req.method} ${req.originalUrl}`);
  next();
});

// ---------- Routes ----------
app.get('/api/health', (req, res) => res.json({ ok: true }));

// Login is open to everyone...
app.use('/api/auth', authRoutes);

// ...everything else first passes through requireUser, which sets req.user
app.use('/api/rides', requireUser, rideRoutes);
app.use('/api/requests', requireUser, requestRoutes);
app.use('/api/activity', requireUser, activityRoutes);

// Unknown /api route -> 404 JSON
app.use((req, res) => res.status(404).json({ error: `Route ${req.method} ${req.originalUrl} not found` }));

// ---------- Error handler ----------
// EXPRESS: middleware with 4 arguments is an error handler. Routes call next(err) to reach it.
app.use((err, req, res, next) => {
  // Mongoose schema validation failed -> 400 with the first message per field
  if (err.name === 'ValidationError') {
    const details = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: details.join(', '), details });
  }
  // A malformed id such as /api/rides/abc -> 400
  if (err.name === 'CastError') {
    return res.status(400).json({ error: `Invalid ${err.path}: ${err.value}` });
  }
  // MONGODB: a unique index was violated (e.g. two users with one phone) -> 409
  if (err.code === 11000) {
    return res.status(409).json({ error: 'That name or phone number is already registered' });
  }
  // Bad JSON in the request body
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
});

// Connect to MongoDB first, then start listening
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  app.listen(PORT, () => console.log(`API running at http://localhost:${PORT}`));
});
