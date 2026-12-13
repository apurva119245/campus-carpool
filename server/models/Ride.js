// MONGODB: Mongoose schema + model for the "rides" collection.
// A schema defines the shape of each document and its validation rules.
const mongoose = require('mongoose');

const phoneRule = [/^\d{10}$/, 'Phone must be exactly 10 digits'];

const rideSchema = new mongoose.Schema(
  {
    from: { type: String, required: [true, 'From is required'], trim: true },
    to: { type: String, required: [true, 'To is required'], trim: true },

    // Stored as "YYYY-MM-DD" and "HH:MM" strings (the same format HTML date/time
    // inputs produce), which keeps the ?date= filter a simple equality match.
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    time: {
      type: String,
      required: [true, 'Time is required'],
      match: [/^\d{2}:\d{2}$/, 'Time must be HH:MM'],
    },

    seatsTotal: {
      type: Number,
      required: [true, 'Total seats is required'],
      min: [1, 'At least 1 seat'],
      max: [8, 'At most 8 seats'],
    },
    seatsLeft: { type: Number, required: true, min: 0 },
    costPerHead: {
      type: Number,
      required: [true, 'Cost per head is required'],
      min: [0, 'Cost cannot be negative'],
    },

    posterName: { type: String, required: [true, 'Your name is required'], trim: true },
    posterPhone: { type: String, required: [true, 'Your phone is required'], match: phoneRule },

    // enum restricts the field to these values only
    status: { type: String, enum: ['open', 'full'], default: 'open' },
  },
  { timestamps: true } // adds createdAt / updatedAt automatically
);

// mongoose.model() creates the model; Mongoose stores it in the "rides" collection.
module.exports = mongoose.model('Ride', rideSchema);
