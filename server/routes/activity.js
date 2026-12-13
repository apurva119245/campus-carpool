// EXPRESS: the logged-in user's activity timeline, mounted at /api/activity
const express = require('express');
const Activity = require('../models/Activity');

const router = express.Router();

// GET /api/activity   -> newest 100 entries for the logged-in user
router.get('/', async (req, res, next) => {
  try {
    // MONGODB: find + sort newest first + limit
    const items = await Activity.find({ userPhone: req.user.phone }).sort({ createdAt: -1 }).limit(100);
    res.json(items);
  } catch (err) {
    next(err);
  }
});

module.exports = router;
