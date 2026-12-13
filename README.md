# 🚗 Campus Carpool

A small MERN app for sharing rides between students. Students post rides, others search and request a seat, and the poster approves or rejects each request. Approving a request takes one seat off the ride.

| Layer    | Tech                                              |
| -------- | ------------------------------------------------- |
| Frontend | React 18 (Vite), React Router, Axios, plain CSS   |
| Backend  | Node.js, Express, CORS, dotenv                    |
| Database | MongoDB Atlas with Mongoose                       |

**Login without signup:** you log in with just your name and 10-digit phone, with no password. The first login creates your user record in MongoDB automatically. After that the name and number are locked together:

- Same name with a different number → *"You already used another number (ending in 1234) with this name."*
- A number already registered under another name → refused.

Matching ignores capital letters and extra spaces. Because names are unique, two students with exactly the same name can't both register.

Your rides, requests and an activity history are stored in MongoDB, so they are all still there after you log out and log back in.

---

## Project structure

```
campus-carpool/
├── client/                    React front end (Vite)
│   └── src/
│       ├── api.js             Axios instance; attaches the login token to every call
│       ├── context/AuthContext.jsx  Logged-in user shared via React Context
│       ├── hooks/useRides.js  Custom hook: fetch rides with loading/error
│       ├── components/        Navbar, RideCard, RideForm, RequestList, ProtectedRoute
│       └── pages/             Login, Home, PostRide, RideDetails, EditRide,
│                              MyRides, MyRequests, Activity
└── server/                    Express API
    ├── server.js              App setup, middleware, error handler
    ├── config/db.js           Mongoose connection
    ├── middleware/requireUser.js  Checks the login token, sets req.user
    ├── models/                Ride, Request, User, Activity (Mongoose schemas)
    ├── routes/                auth, rides, requests, activity (REST endpoints)
    └── seed.js                Loads 7 users, 5 rides, 3 requests + their activity
```

---

## Setup

**Prerequisites:** Node.js 18 or newer and a free MongoDB Atlas cluster.

### 1. MongoDB Atlas

1. Create a free cluster at <https://cloud.mongodb.com>.
2. Under **Database Access**, add a database user.
3. Under **Network Access**, allow your IP (or `0.0.0.0/0` for a lab demo).
4. Click **Connect → Drivers** and copy the connection string.

### 2. Server

```bash
cd server
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `server/.env` and paste your connection string into `MONGO_URI`, putting the database name `campus_carpool` before the `?`:

```
MONGO_URI=mongodb+srv://user:pass@cluster0.xxxxx.mongodb.net/campus_carpool?retryWrites=true&w=majority
```

Then:

```bash
npm run seed    # optional: wipes ALL data and adds 7 users, 5 rides, 3 requests
npm run dev     # starts the API on http://localhost:5000 (restarts on file changes)
```

### 3. Client

In a second terminal:

```bash
cd client
npm install
npm run dev     # opens on http://localhost:5173
```

The client calls `http://localhost:5000/api` by default. To change it, copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

---

## REST API

All responses are JSON. Errors look like `{ "error": "message" }`.

Login returns a random **token**. Every other endpoint needs the header `Authorization: Bearer <token>`. The `requireUser` middleware looks the token up in MongoDB and sets `req.user`, so the server always knows who is calling. It never trusts a name or phone sent in the body. Logging out deletes the token, and logging in again creates a new one, which signs out any other browser using the same account.

| Method | Endpoint                                | What it does                                                    |
| ------ | --------------------------------------- | --------------------------------------------------------------- |
| POST   | `/api/auth/login`                       | Log in with `{ name, phone }`. Creates the user the first time; afterwards name and phone must match |
| POST   | `/api/auth/logout`                      | End the session (data is kept)                                  |
| GET    | `/api/rides?to=&date=`                  | List rides. `to` is a partial, case-insensitive match; `date` is `YYYY-MM-DD` |
| GET    | `/api/rides/mine`                       | Rides posted by the logged-in user                              |
| GET    | `/api/rides/:id`                        | One ride                                                        |
| POST   | `/api/rides`                            | Create a ride; the poster is the logged-in user                 |
| PUT    | `/api/rides/:id`                        | Update a ride (poster only; `seatsLeft` is recalculated from approved requests) |
| DELETE | `/api/rides/:id`                        | Delete a ride **and all its requests** (poster only)            |
| POST   | `/api/requests`                         | Request a seat on `{ rideId }` as the logged-in user            |
| GET    | `/api/requests?rideId=`                 | Requests for one ride (phone numbers only shown to the poster)  |
| GET    | `/api/requests?requesterPhone=`         | Your own requests, with ride details populated                  |
| GET    | `/api/requests/received`                | Requests on every ride you posted                               |
| PATCH  | `/api/requests/:id`                     | `{ status: 'approved' \| 'rejected' }` (poster only). On approve, `seatsLeft` drops by 1 and the ride becomes `full` at 0 |
| GET    | `/api/activity`                         | Your activity history, newest first                             |

### Status codes used

| Code | When                                                                          |
| ---- | ----------------------------------------------------------------------------- |
| 200  | Success                                                                       |
| 201  | Ride, request or new user created                                             |
| 400  | Validation failed, malformed id, missing query param, request on own ride     |
| 401  | No login token, or the session has ended                                      |
| 403  | Edit, delete, approve or reject by someone who isn't the ride's poster; viewing someone else's requests |
| 404  | Ride, request or route not found                                              |
| 409  | Name used with another number (or number with another name), ride full, no seats left, duplicate request, request already decided |
| 500  | Unexpected server error                                                       |

Approving uses a single atomic MongoDB update (`findOneAndUpdate` with `seatsLeft: { $gt: 0 }` and `$inc: -1`), so seats can never go negative even if two approvals happen at once.

---

## Pages

| Route           | Page                                                                  |
| --------------- | --------------------------------------------------------------------- |
| `/login`        | Log in with name + phone (the only page open without logging in)     |
| `/`             | Rides feed with "Going to" and date filters                           |
| `/post`         | Post a ride (RideForm)                                                |
| `/ride/:id`     | Ride details, request-a-seat form, requests list                      |
| `/edit/:id`     | Edit a ride (same RideForm, pre-filled)                               |
| `/my-rides`     | Every ride you posted, with its incoming requests and Approve/Reject  |
| `/my-requests`  | Your seat requests and their status                                   |
| `/activity`     | Your history: logins, rides posted, requests sent/received, decisions |

Every page except `/login` is wrapped in `ProtectedRoute`, which redirects to `/login` when nobody is logged in and returns you to the page you wanted afterwards.

**Managing a ride:** only the person who posted a ride sees Edit, Delete, requester phone numbers and Approve/Reject, either on the ride page or in **My Rides**. Everyone else sees a **Request a Seat** button, or the status of the request they already made. The server enforces this from the login token, so it can't be bypassed by calling the API directly.

**Activity:** each action is written to the `activities` collection for everyone it affects. For example, when Aarav approves Ishaan's request, Aarav's history says "Approved Ishaan Verma's request…" and Ishaan's says "Aarav Mehta approved your request…".

This login is an identity check for a lab project, not real security: there is no password, so anyone who knows both a student's name and phone can log in as them.

---

## Demo script (about 3 minutes)

1. **MongoDB (30s):** show `server/models/Ride.js`, `Request.js` and `User.js` (schema, validation, `ref`, `unique`). Run `npm run seed`, then open the collections in Atlas → Browse Collections.
2. **Express (45s):** show `server/server.js` (CORS, `express.json()`, routers, error handler), the `requireUser` middleware, the name/phone check in `routes/auth.js`, and the PATCH route in `routes/requests.js`. Keep the server terminal visible; it logs every request.
3. **React (1m 30s):**
   - Login: submit empty to show validation. Try **Aarav Mehta** with **9000000000** to show the "already used another number" message, then log in as a brand-new name and phone. Point at `AuthContext.jsx` (`createContext` / `useContext`) and `ProtectedRoute`.
   - Feed: filter "Going to: airport". Point at `hooks/useRides.js` (custom hook with `useState` + `useEffect`) and `RideCard` props.
   - Open the seeded **Main Gate → Airport** ride and click **Request a Seat** (`useParams` reads the id).
   - Log out, log in as **Aarav Mehta / 9876500001**. Open **My Rides**: approve a request and watch seats left drop. Refresh Atlas to show the change.
   - Open **Activity**: the earlier login, the incoming requests and the approval are all there after logging out and back in.
   - Log in as **Ishaan Verma / 9123400001**: **My Requests** and **Activity** show the decision.
4. **Wrap-up (15s):** delete a ride and show its requests are gone in Atlas.

Seeded users you can log in as: posters `9876500001` to `9876500005` (Aarav Mehta, Priya Nair, Rohan Gupta, Sneha Iyer, Kabir Singh), and requesters `9123400001` (Ishaan Verma) and `9123400002` (Meera Joshi). Use exactly these name and phone pairs. Any new name with a new phone also works.

Search the code for `// REACT`, `// EXPRESS` and `// MONGODB` to find the commented concept lines quickly.
