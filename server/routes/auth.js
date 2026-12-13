// EXPRESS: login / logout routes, mounted at /api/auth in server.js
const crypto = require('crypto');
const express = require('express');
const User = require('../models/User');
const { normalizeName } = require('../models/User');
const { logActivity } = require('../models/Activity');
const requireUser = require('../middleware/requireUser');

const router = express.Router();

// POST /api/auth/login   body: { name, phone }
// No signup step. The first login creates the user; after that the same name
// must always come with the same phone number (and vice versa).
router.post('/login', async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim().replace(/\s+/g, ' ');
    const phone = String(req.body.phone || '').trim();

    // Basic validation with clear 400 messages
    if (!name) return res.status(400).json({ error: 'Name is required' });
    if (!/^\d{10}$/.test(phone)) return res.status(400).json({ error: 'Phone must be exactly 10 digits' });

    const nameKey = normalizeName(name);

    // MONGODB: look the person up both ways
    const byName = await User.findOne({ nameKey });
    const byPhone = await User.findOne({ phone });

    // Same name, different number -> refuse (409 Conflict)
    if (byName && byName.phone !== phone) {
      return res.status(409).json({
        error: `You already used another number (ending in ${byName.phone.slice(-4)}) with this name. Please log in with that number.`,
      });
    }
    // Number already belongs to someone else -> refuse
    if (byPhone && byPhone.nameKey !== nameKey) {
      return res.status(409).json({ error: 'This phone number is already registered under a different name.' });
    }

    const isNew = !byName;
    // MONGODB: create() inserts a new document; for a returning user we reuse theirs
    const user = isNew ? await User.create({ name, nameKey, phone }) : byName;

    // A fresh random token for this login session
    user.token = crypto.randomBytes(24).toString('hex');
    const previousLoginAt = user.lastLoginAt;
    user.lastLoginAt = new Date();
    await user.save();

    await logActivity(phone, isNew ? 'joined' : 'login', isNew ? 'Joined Campus Carpool' : 'Logged in');

    res.status(isNew ? 201 : 200).json({
      name: user.name,
      phone: user.phone,
      token: user.token,
      isNew,
      previousLoginAt,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout   -> forget the token (the user's data stays in MongoDB)
router.post('/logout', requireUser, async (req, res, next) => {
  try {
    req.user.token = undefined;
    await req.user.save();
    await logActivity(req.user.phone, 'logout', 'Logged out');
    res.json({ message: 'Logged out' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
