// EXPRESS: router for seat requests, mounted at /api/requests (behind requireUser)
const express = require('express');
const mongoose = require('mongoose');
const Ride = require('../models/Ride');
const Request = require('../models/Request');
const { logActivity } = require('../models/Activity');

const router = express.Router();

const label = (ride) => `${ride.from} → ${ride.to} (${ride.date} ${ride.time})`;

// POST /api/requests   body: { rideId }   -> the logged-in user requests a seat
router.post('/', async (req, res, next) => {
  try {
    const { rideId } = req.body;
    const me = req.user;

    if (!mongoose.isValidObjectId(rideId)) {
      return res.status(400).json({ error: 'A valid rideId is required' });
    }

    const ride = await Ride.findById(rideId);
    if (!ride) return res.status(404).json({ error: 'Ride not found' });
    if (ride.seatsLeft === 0) return res.status(409).json({ error: 'This ride is already full' });
    if (me.phone === ride.posterPhone) {
      return res.status(400).json({ error: 'You cannot request a seat on your own ride' });
    }

    // MONGODB: findOne() with $in -> has this user already asked for this ride?
    const existing = await Request.findOne({
      rideId,
      requesterPhone: me.phone,
      status: { $in: ['pending', 'approved'] },
    });
    if (existing) {
      return res.status(409).json({ error: `You already have a ${existing.status} request for this ride` });
    }

    const request = await Request.create({ rideId, requesterName: me.name, requesterPhone: me.phone });

    // Log it for both people: the requester and the ride's poster
    await logActivity(me.phone, 'request_sent', `Requested a seat on ${label(ride)}`, ride._id);
    await logActivity(ride.posterPhone, 'request_received', `${me.name} requested a seat on your ride ${label(ride)}`, ride._id);

    res.status(201).json(request);
  } catch (err) {
    next(err);
  }
});

// GET /api/requests/received   -> requests on every ride the logged-in user posted
router.get('/received', async (req, res, next) => {
  try {
    // MONGODB: first get the ids of my rides, then all requests whose rideId is $in that list
    const myRides = await Ride.find({ posterPhone: req.user.phone }).select('_id');
    const requests = await Request.find({ rideId: { $in: myRides.map((r) => r._id) } }).sort({ createdAt: -1 });
    res.json(requests);
  } catch (err) {
    next(err);
  }
});

// GET /api/requests?rideId=...          -> all requests for one ride
// GET /api/requests?requesterPhone=...  -> the logged-in user's own requests
router.get('/', async (req, res, next) => {
  try {
    const { rideId, requesterPhone } = req.query;

    if (rideId) {
      if (!mongoose.isValidObjectId(rideId)) return res.status(400).json({ error: 'Invalid rideId' });
      const ride = await Ride.findById(rideId);
      if (!ride) return res.status(404).json({ error: 'Ride not found' });

      const requests = await Request.find({ rideId }).sort({ createdAt: -1 }); // newest first

      // Only the poster sees other people's phone numbers
      if (ride.posterPhone !== req.user.phone) {
        return res.json(
          requests.map((r) => {
            const obj = r.toObject();
            if (obj.requesterPhone !== req.user.phone) obj.requesterPhone = null;
            return obj;
          })
        );
      }
      return res.json(requests);
    }

    if (requesterPhone) {
      if (requesterPhone !== req.user.phone) {
        return res.status(403).json({ error: 'You can only view your own requests' });
      }
      // MONGODB: populate() replaces the rideId ObjectId with the full Ride document,
      // like a JOIN in SQL. That is what the `ref: 'Ride'` in the schema enables.
      const requests = await Request.find({ requesterPhone })
        .populate('rideId')
        .sort({ createdAt: -1 });
      return res.json(requests);
    }

    res.status(400).json({ error: 'Provide ?rideId= or ?requesterPhone=' });
  } catch (err) {
    next(err);
  }
});

// PATCH /api/requests/:id   body: { status: 'approved' | 'rejected' }
// Only the ride's poster (identified by their login token) may decide.
router.patch('/:id', async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: "Status must be 'approved' or 'rejected'" });
    }

    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ error: 'Request not found' });

    const ride = await Ride.findById(request.rideId);
    if (!ride) return res.status(404).json({ error: 'Ride for this request no longer exists' });

    if (ride.posterPhone !== req.user.phone) {
      return res.status(403).json({ error: 'Only the person who posted this ride can approve or reject' });
    }
    if (request.status !== 'pending') {
      return res.status(409).json({ error: `This request is already ${request.status}` });
    }

    let updatedRide = ride;

    if (status === 'approved') {
      // MONGODB: an atomic update. The filter only matches if a seat is still free,
      // and $inc subtracts 1 in the same operation, so two approvals at the same
      // moment can never push seatsLeft below 0.
      updatedRide = await Ride.findOneAndUpdate(
        { _id: ride._id, seatsLeft: { $gt: 0 } },
        { $inc: { seatsLeft: -1 } },
        { new: true } // return the document after the update
      );
      if (!updatedRide) return res.status(409).json({ error: 'No seats left on this ride' });

      // Mark the ride as full when the last seat is taken
      if (updatedRide.seatsLeft === 0) {
        updatedRide.status = 'full';
        await updatedRide.save();
      }
    }

    request.status = status;
    await request.save();

    // Log the decision for the poster and for the requester
    const verb = status === 'approved' ? 'Approved' : 'Rejected';
    await logActivity(
      req.user.phone,
      status === 'approved' ? 'approved_someone' : 'rejected_someone',
      `${verb} ${request.requesterName}'s request for ${label(ride)}`,
      ride._id
    );
    await logActivity(
      request.requesterPhone,
      status === 'approved' ? 'request_approved' : 'request_rejected',
      `${ride.posterName} ${status} your request for ${label(ride)}`,
      ride._id
    );

    res.json({ request, ride: updatedRide });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
