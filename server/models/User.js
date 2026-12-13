// MONGODB: Mongoose schema + model for the "users" collection.
// There is no signup and no password. A user is a name + phone, created the
// first time they log in. After that, the name and phone are locked together.
const mongoose = require('mongoose');

// "  Aarav   MEHTA " -> "aarav mehta"  (so name matching ignores case and spacing)
function normalizeName(name) {
  return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase();
}

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Name is required'], trim: true },

    // unique: true builds a MongoDB index, so the database itself refuses
    // a second user with the same name or the same phone.
    nameKey: { type: String, required: true, unique: true },
    phone: {
      type: String,
      required: [true, 'Phone is required'],
      unique: true,
      match: [/^\d{10}$/, 'Phone must be exactly 10 digits'],
    },

    // Random token handed out at login; the browser sends it with every request
    token: { type: String, index: true },
    lastLoginAt: { type: Date },
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);
module.exports = User;
module.exports.normalizeName = normalizeName;
