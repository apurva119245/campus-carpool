// MONGODB: Mongoose schema + model for the "requests" collection.
const mongoose = require('mongoose');

const requestSchema = new mongoose.Schema({
  // ObjectId reference to a document in the Rides collection.
  // `ref: 'Ride'` lets us call .populate('rideId') to pull in the full ride.
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride', required: true },

  requesterName: { type: String, required: [true, 'Your name is required'], trim: true },
  requesterPhone: {
    type: String,
    required: [true, 'Your phone is required'],
    match: [/^\d{10}$/, 'Phone must be exactly 10 digits'],
  },

  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  createdAt: { type: Date, default: Date.now },
});

module.exports = mongoose.model('Request', requestSchema);
