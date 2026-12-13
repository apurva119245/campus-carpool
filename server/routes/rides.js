// EXPRESS: a Router groups related routes. server.js mounts this at /api/rides
// (behind the requireUser middleware), so router.get('/') handles GET /api/rides
// and req.user is always the logged-in user.
const express = require('express');
const Ride = require('../models/Ride');
const Request = require('../models/Request');
const { logActivity } = require('../models/Activity');

const router = express.Router();

// Only these fields may be set by the client. The poster comes from req.user,
// and seatsLeft/status are computed here.
const EDITABLE = ['from', 'to', 'date', 'time', 'seatsTotal', 'costPerHead'];

function pick(body) {
  const data = {};
  for (const key of EDITABLE) if (body[key] !== undefined) data[key] = body[key];
  return data;
}

const label = (ride) => `${ride.from} → ${ride.to} (${ride.date} ${ride.time})`;

// Escape user input before putting it in a regular expression
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// GET /api/rides?to=&date=   -> list rides, optionally filtered
router.get('/', async (req, res, next) => {
  try {
    // EXPRESS: query string values arrive in req.query
    const { to, date } = req.query;

    // MONGODB: build a filter object for find()
    const filter = {};
    if (to) filter.to = { $regex: escapeRegex(to.trim()), $options: 'i' }; // partial, case-insensitive
    if (date) filter.date = date; // exact day

    // MONGODB: find() with a filter, sorted by date then time (1 = ascending)
    const rides = await Ride.find(filter).sort({ date: 1, time: 1 });
    res.json(rides);
  } catch (err) {
    next(err); // hand errors to the error middleware in server.js
  }
});

// GET /api/rides/mine   -> rides posted by the logged-in user
// (declared before /:id, otherwise "mine" would be treated as an id)
router.get('/mine', async (req, res, next) => {
  try {
    const rides = await Ride.find({ posterPhone: req.user.phone }).sort({ date: 1, time: 1 });
    res.json(rides);
  } catch (err) {
    next(err);
  }
});

// GET /api/rides/:id   -> one ride
router.get('/:id', async (req, res, next) => {
  try {
    // EXPRESS: route params (the :id part of the URL) arrive in req.params
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    res.json(ride);
  } catch (err) {
    next(err);
  }
});

// POST /api/rides   -> create a ride, posted by the logged-in user
router.post('/', async (req, res, next) => {
  try {
    // EXPRESS: the JSON body is parsed by express.json() into req.body
    const data = pick(req.body);
    data.posterName = req.user.name;
    data.posterPhone = req.user.phone;
    data.seatsLeft = data.seatsTotal; // a new ride starts with every seat free
    data.status = 'open';

    // MONGODB: create() validates against the schema, then inserts the document
    const ride = await Ride.create(data);
    await logActivity(req.user.phone, 'ride_posted', `Posted a ride ${label(ride)}`, ride._id);
    res.status(201).json(ride); // 201 Created
  } catch (err) {
    next(err);
  }
});

// PUT /api/rides/:id   -> update a ride (only by its poster)
router.put('/:id', async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ error: 'Ride not found' });

    if (ride.posterPhone !== req.user.phone) {
      return res.status(403).json({ error: 'Only the person who posted this ride can edit it' });
    }

    const data = pick(req.body);

    // If the total seats change, recompute seatsLeft from the approved requests.
    if (data.seatsTotal !== undefined) {
      // MONGODB: countDocuments() counts matching documents
      const approved = await Request.countDocuments({ rideId: ride._id, status: 'approved' });
      const total = Number(data.seatsTotal);
      if (total < approved) {
        return res
          .status(400)
          .json({ error: `${approved} seat(s) are already approved, so total seats cannot be below ${approved}` });
      }
      data.seatsLeft = total - approved;
      data.status = data.seatsLeft === 0 ? 'full' : 'open';
    }

    // MONGODB: change the document in memory, then save() runs validation and writes it
    ride.set(data);
    await ride.save();
    await logActivity(req.user.phone, 'ride_edited', `Edited your ride ${label(ride)}`, ride._id);
    res.json(ride);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/rides/:id   -> delete a ride AND all of its requests (poster only)
router.delete('/:id', async (req, res, next) => {
  try {
    const ride = await Ride.findById(req.params.id);
    if (!ride) return res.status(404).json({ error: 'Ride not found' });

    if (ride.posterPhone !== req.user.phone) {
      return res.status(403).json({ error: 'Only the person who posted this ride can delete it' });
    }

    // Tell everyone with a live request that the ride was cancelled
    const affected = await Request.find({ rideId: ride._id, status: { $in: ['pending', 'approved'] } });
    for (const r of affected) {
      await logActivity(r.requesterPhone, 'ride_cancelled', `${ride.posterName} cancelled the ride ${label(ride)}`);
    }

    // MONGODB: deleteOne() removes the ride; deleteMany() removes all its requests
    await ride.deleteOne();
    const result = await Request.deleteMany({ rideId: ride._id });
    await logActivity(req.user.phone, 'ride_deleted', `Deleted your ride ${label(ride)}`);
    res.json({ message: 'Ride deleted', deletedRequests: result.deletedCount });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
