// Seed script: wipes all collections and inserts sample users, 5 rides, 3 requests
// and matching activity entries.
// Run with:  npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('./config/db');
const Ride = require('./models/Ride');
const Request = require('./models/Request');
const User = require('./models/User');
const Activity = require('./models/Activity');
const { normalizeName } = require('./models/User');

// Dates relative to today, so the sample rides are always upcoming
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10); // YYYY-MM-DD
}

const rides = [
  { from: 'Main Gate', to: 'Airport', date: daysFromNow(1), time: '06:30', seatsTotal: 3, costPerHead: 250, posterName: 'Aarav Mehta', posterPhone: '9876500001' },
  { from: 'Boys Hostel', to: 'Central Railway Station', date: daysFromNow(1), time: '17:00', seatsTotal: 2, costPerHead: 120, posterName: 'Priya Nair', posterPhone: '9876500002' },
  { from: 'Library', to: 'City Mall', date: daysFromNow(2), time: '15:30', seatsTotal: 4, costPerHead: 60, posterName: 'Rohan Gupta', posterPhone: '9876500003' },
  { from: 'Girls Hostel', to: 'Airport', date: daysFromNow(3), time: '09:15', seatsTotal: 3, costPerHead: 230, posterName: 'Sneha Iyer', posterPhone: '9876500004' },
  { from: 'Main Gate', to: 'Tech Park', date: daysFromNow(4), time: '08:00', seatsTotal: 1, costPerHead: 80, posterName: 'Kabir Singh', posterPhone: '9876500005' },
].map((r) => ({ ...r, seatsLeft: r.seatsTotal, status: 'open' }));

const people = [
  ...rides.map((r) => ({ name: r.posterName, phone: r.posterPhone })),
  { name: 'Ishaan Verma', phone: '9123400001' },
  { name: 'Meera Joshi', phone: '9123400002' },
];

const label = (r) => `${r.from} → ${r.to} (${r.date} ${r.time})`;

async function seed() {
  await connectDB();

  // MONGODB: deleteMany({}) with an empty filter removes every document
  await Promise.all([Request.deleteMany({}), Ride.deleteMany({}), User.deleteMany({}), Activity.deleteMany({})]);

  // MONGODB: insertMany() inserts an array of documents in one call.
  // Each name is locked to its phone, so log in with exactly these pairs.
  await User.insertMany(people.map((p) => ({ ...p, nameKey: normalizeName(p.name) })));
  const created = await Ride.insertMany(rides);

  // A few pending requests, so approve/reject can be demoed right away
  const requests = [
    { ride: created[0], name: 'Ishaan Verma', phone: '9123400001' },
    { ride: created[0], name: 'Meera Joshi', phone: '9123400002' },
    { ride: created[2], name: 'Ishaan Verma', phone: '9123400001' },
  ];
  await Request.insertMany(
    requests.map((r) => ({ rideId: r.ride._id, requesterName: r.name, requesterPhone: r.phone }))
  );

  // Matching activity history
  await Activity.insertMany([
    ...people.map((p) => ({ userPhone: p.phone, type: 'joined', message: 'Joined Campus Carpool' })),
    ...created.map((r) => ({ userPhone: r.posterPhone, type: 'ride_posted', message: `Posted a ride ${label(r)}`, rideId: r._id })),
    ...requests.flatMap((r) => [
      { userPhone: r.phone, type: 'request_sent', message: `Requested a seat on ${label(r.ride)}`, rideId: r.ride._id },
      { userPhone: r.ride.posterPhone, type: 'request_received', message: `${r.name} requested a seat on your ride ${label(r.ride)}`, rideId: r.ride._id },
    ]),
  ]);

  console.log(`Seeded ${people.length} users, ${created.length} rides, ${requests.length} requests.`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
