// EXPRESS: custom middleware. It runs before the route handler and decides
// whether the request may continue.
//
// The browser sends   Authorization: Bearer <token>   on every API call.
// We look the token up in MongoDB; if it belongs to a user, we attach that
// user to req.user and call next(). Otherwise we stop with 401.
const User = require('../models/User');

async function requireUser(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    const token = header.startsWith('Bearer ') ? header.slice(7) : null;
    if (!token) return res.status(401).json({ error: 'Please log in first' });

    const user = await User.findOne({ token });
    if (!user) return res.status(401).json({ error: 'Your session has ended. Please log in again.' });

    req.user = user; // route handlers now know exactly who is calling
    next();
  } catch (err) {
    next(err);
  }
}

module.exports = requireUser;
