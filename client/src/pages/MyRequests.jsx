import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTime } from '../utils';

// Route "/my-requests": every seat request made by the logged-in user
export default function MyRequests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // REACT: load the requests when the page opens (and if the user changes)
  useEffect(() => {
    setLoading(true);
    setError('');
    // AXIOS: GET /api/requests?requesterPhone=... (the server populates each ride)
    api
      .get('/requests', { params: { requesterPhone: user.phone } })
      .then((res) => setRequests(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [user.phone]);

  return (
    <>
      <h1>My Requests</h1>
      <p className="muted">Seats you have asked for, and whether the poster said yes.</p>

      {loading && <div className="loader">Loading requests…</div>}
      {!loading && error && <div className="alert alert-error">{error}</div>}

      {!loading && !error && requests.length === 0 && (
        <div className="empty">
          <p>You haven't requested any seats yet.</p>
          <Link to="/">Browse rides</Link>
        </div>
      )}

      {!loading && !error && requests.length > 0 && (
        <ul className="my-requests">
          {requests.map((r) => {
            const ride = r.rideId; // populated Ride document (or null if it was removed)
            return (
              <li key={r._id} className="card my-request">
                {ride ? (
                  <Link to={`/ride/${ride._id}`} className="my-request-ride">
                    <div className="route">
                      <span className="place">{ride.from}</span>
                      <span className="arrow">→</span>
                      <span className="place">{ride.to}</span>
                    </div>
                    <div className="muted small">
                      {formatDate(ride.date)} · {formatTime(ride.time)} · ₹{ride.costPerHead}/head · by {ride.posterName}
                      {/* Show the poster's number once the seat is confirmed */}
                      {r.status === 'approved' && <> · 📞 {ride.posterPhone}</>}
                    </div>
                  </Link>
                ) : (
                  <span className="muted">This ride was removed</span>
                )}
                <span className={`badge badge-${r.status}`}>{r.status}</span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
