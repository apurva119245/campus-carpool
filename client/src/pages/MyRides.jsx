import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import RequestList from '../components/RequestList';
import { formatDate, formatTime } from '../utils';

// Route "/my-rides": every ride the logged-in user posted, with the seat
// requests that came in for each one. Only the poster ever sees this page's
// buttons, and the server double-checks on every approve/reject.
export default function MyRides() {
  const [rides, setRides] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busyId, setBusyId] = useState(null);

  // REACT: load my rides and the requests they received when the page opens
  useEffect(() => {
    Promise.all([api.get('/rides/mine'), api.get('/requests/received')])
      .then(([ridesRes, reqRes]) => {
        setRides(ridesRes.data);
        setRequests(reqRes.data);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  async function handleDecide(requestId, status) {
    setBusyId(requestId);
    setActionError('');
    try {
      // AXIOS: PATCH /api/requests/:id. On approve the server decrements seatsLeft.
      const res = await api.patch(`/requests/${requestId}`, { status });
      // Replace the changed request and ride in state with the server's versions
      setRequests((prev) => prev.map((r) => (r._id === requestId ? res.data.request : r)));
      setRides((prev) => prev.map((r) => (r._id === res.data.ride._id ? res.data.ride : r)));
    } catch (err) {
      setActionError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  if (loading) return <div className="loader">Loading your rides…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  const totalPending = requests.filter((r) => r.status === 'pending').length;

  return (
    <>
      <div className="hero">
        <div>
          <h1>My Rides</h1>
          <p className="muted">
            Requests for the rides you posted.{' '}
            {totalPending > 0 ? <strong>{totalPending} waiting for your answer.</strong> : 'Nothing waiting right now.'}
          </p>
        </div>
        <Link to="/post" className="btn btn-primary">+ Post a Ride</Link>
      </div>

      {actionError && <div className="alert alert-error">{actionError}</div>}

      {rides.length === 0 && (
        <div className="empty">
          <p>You haven't posted any rides yet.</p>
          <Link to="/post">Post your first ride</Link>
        </div>
      )}

      <div className="my-rides">
        {rides.map((ride) => {
          // Requests belonging to this ride only
          const forRide = requests.filter((r) => r.rideId === ride._id);
          const pending = forRide.filter((r) => r.status === 'pending').length;
          const isFull = ride.seatsLeft === 0;

          return (
            <section key={ride._id} className="card">
              <div className="detail-head">
                <Link to={`/ride/${ride._id}`} className="my-request-ride">
                  <div className="route">
                    <span className="place">{ride.from}</span>
                    <span className="arrow">→</span>
                    <span className="place">{ride.to}</span>
                  </div>
                  <div className="muted small">
                    {formatDate(ride.date)} · {formatTime(ride.time)} · ₹{ride.costPerHead}/head ·{' '}
                    {ride.seatsLeft} of {ride.seatsTotal} seats left
                  </div>
                </Link>
                <div className="request-actions">
                  {pending > 0 && <span className="badge badge-pending">{pending} pending</span>}
                  <span className={`badge ${isFull ? 'badge-full' : 'badge-open'}`}>{isFull ? 'Full' : 'Open'}</span>
                </div>
              </div>

              <RequestList
                requests={forRide}
                isPoster
                onDecide={handleDecide}
                busyId={busyId}
                noSeatsLeft={isFull}
              />
            </section>
          );
        })}
      </div>
    </>
  );
}
