// MONGODB: the "activities" collection. A permanent log of what each user did
// (or what happened to them), so it is still there after logging out and back in.
const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema({
  userPhone: { type: String, required: true, index: true }, // whose timeline this belongs to
  type: {
    type: String,
    required: true,
    enum: [
      'joined', 'login', 'logout',
      'ride_posted', 'ride_edited', 'ride_deleted', 'ride_cancelled',
      'request_sent', 'request_received',
      'request_approved', 'request_rejected',
      'approved_someone', 'rejected_someone',
    ],
  },
  message: { type: String, required: true },
  rideId: { type: mongoose.Schema.Types.ObjectId, ref: 'Ride' },
  createdAt: { type: Date, default: Date.now },
});

const Activity = mongoose.model('Activity', activitySchema);

// Helper used by the routes. Logging should never break the real action,
// so errors are only printed.
async function logActivity(userPhone, type, message, rideId) {
  try {
    await Activity.create({ userPhone, type, message, rideId });
  } catch (err) {
    console.error('Could not log activity:', err.message);
  }
}

module.exports = Activity;
module.exports.logActivity = logActivity;
