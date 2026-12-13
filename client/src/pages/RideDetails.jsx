import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import api, { getErrorMessage } from '../api';
import RequestList from '../components/RequestList';
import { useAuth } from '../context/AuthContext';
import { formatDate, formatTime } from '../utils';

// Route "/ride/:id": ride details, request-a-seat button, and the requests list
export default function RideDetails() {
  // REACT ROUTER: useParams reads the :id part of the URL
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth(); // the logged-in user (from context)

  // REACT: useState for everything that changes on this page
  const [ride, setRide] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState(null); // { type: 'success' | 'error', text }
  const [sending, setSending] = useState(false);
  const [busyId, setBusyId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      // Fetch the ride and its requests in parallel
      const [rideRes, reqRes] = await Promise.all([
        api.get(`/rides/${id}`),
        api.get('/requests', { params: { rideId: id } }),
      ]);
      setRide(rideRes.data);
      setRequests(reqRes.data);
      setError('');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  // REACT: useEffect loads data when the page opens or the :id changes
  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  if (loading) return <div className="loader">Loading ride…</div>;
  if (error) {
    return (
      <div className="empty">
        <div className="alert alert-error">{error}</div>
        <Link to="/">← Back to rides</Link>
      </div>
    );
  }

  // Derived values: who is looking at this page?
  const isPoster = user.phone === ride.posterPhone;
  const isFull = ride.seatsLeft === 0;
  const myRequest = requests.find((r) => r.requesterPhone === user.phone && r.status !== 'rejected');
  const pending = requests.filter((r) => r.status === 'pending').length;

  // ---- Request a seat as the logged-in user ----
  async function handleRequest() {
    setSending(true);
    setMessage(null);
    try {
      // AXIOS: POST /api/requests
      // AXIOS: POST /api/requests. The server knows who we are from the login token.
      await api.post('/requests', { rideId: id });
      setMessage({ type: 'success', text: 'Request sent! The poster will approve or reject it.' });
      await loadData();
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setSending(false);
    }
  }

  // ---- Poster approves / rejects ----
  async function handleDecide(requestId, status) {
    setBusyId(requestId);
    setMessage(null);
    try {
      // AXIOS: PATCH /api/requests/:id. On approve the server decrements seatsLeft.
      const res = await api.patch(`/requests/${requestId}`, { status });
      // Update state with what the server returned so the UI matches the database
      setRide(res.data.ride);
      setRequests((prev) => prev.map((r) => (r._id === requestId ? res.data.request : r)));
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete() {
    if (!window.confirm('Delete this ride and all of its requests?')) return;
    try {
      await api.delete(`/rides/${id}`);
      navigate('/'); // back to the feed after deleting
    } catch (err) {
      setMessage({ type: 'error', text: getErrorMessage(err) });
    }
  }

  return (
    <>
      <Link to="/" className="back-link">← All rides</Link>

      {/* ---- Ride info ---- */}
      <section className="card ride-detail">
        <div className="detail-head">
          <div className="route big">
            <span className="place">{ride.from}</span>
            <span className="arrow">→</span>
            <span className="place">{ride.to}</span>
          </div>
          <span className={`badge ${isFull ? 'badge-full' : 'badge-open'}`}>{isFull ? 'Full' : 'Open'}</span>
        </div>

        <div className="stats">
          <div><span>Date</span><strong>{formatDate(ride.date)}</strong></div>
          <div><span>Time</span><strong>{formatTime(ride.time)}</strong></div>
          <div><span>Seats left</span><strong>{ride.seatsLeft} / {ride.seatsTotal}</strong></div>
          <div><span>Cost per head</span><strong>₹{ride.costPerHead}</strong></div>
        </div>

        <p className="muted">
          Posted by <strong>{isPoster ? 'you' : ride.posterName}</strong>
          {/* The poster's number is shared once your seat is approved */}
          {myRequest?.status === 'approved' && <> · 📞 {ride.posterPhone}</>}
        </p>

        {message && <div className={`alert alert-${message.type}`}>{message.text}</div>}

        {/* Conditional rendering: different actions for the poster and for everyone else */}
        {isPoster ? (
          <div className="poster-actions">
            <Link to={`/edit/${ride._id}`} className="btn btn-ghost">Edit ride</Link>
            <button className="btn btn-danger-outline" onClick={handleDelete}>Delete ride</button>
          </div>
        ) : myRequest ? (
          <p className="request-status">
            Your request: <span className={`badge badge-${myRequest.status}`}>{myRequest.status}</span>
          </p>
        ) : isFull ? (
          <p className="muted">This ride is full. Try another one.</p>
        ) : (
          <button className="btn btn-primary" onClick={handleRequest} disabled={sending}>
            {sending ? 'Sending…' : 'Request a Seat'}
          </button>
        )}
      </section>

      {/* ---- Requests list ---- */}
      <section className="card requests-card">
        <div className="section-head">
          <h2>Requests</h2>
          {pending > 0 && <span className="badge badge-pending">{pending} pending</span>}
        </div>
        {isPoster && <p className="muted small">You posted this ride, so you can approve or reject requests.</p>}

        <RequestList
          requests={requests}
          isPoster={isPoster}
          onDecide={handleDecide}
          busyId={busyId}
          noSeatsLeft={isFull}
        />
      </section>
    </>
  );
}
