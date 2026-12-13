import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { getErrorMessage } from '../api';

// One icon per activity type
const ICONS = {
  joined: '🎉',
  login: '🔓',
  logout: '🔒',
  ride_posted: '🚗',
  ride_edited: '✏️',
  ride_deleted: '🗑️',
  ride_cancelled: '⚠️',
  request_sent: '🙋',
  request_received: '📩',
  request_approved: '✅',
  request_rejected: '❌',
  approved_someone: '👍',
  rejected_someone: '👎',
};

// Route "/activity": the logged-in user's history, stored in MongoDB,
// so it is still here after logging out and back in.
export default function Activity() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    // AXIOS: GET /api/activity (the server picks the user from the token)
    api
      .get('/activity')
      .then((res) => setItems(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loader">Loading activity…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <>
      <h1>My Activity</h1>
      <p className="muted">Everything you've done on Campus Carpool, newest first.</p>

      {items.length === 0 ? (
        <div className="empty">No activity yet.</div>
      ) : (
        <ul className="card timeline">
          {items.map((a) => (
            <li key={a._id} className="timeline-item">
              <span className="timeline-icon">{ICONS[a.type] || '•'}</span>
              <div className="timeline-body">
                {/* Link to the ride if it still exists in the activity entry */}
                {a.rideId && !['ride_deleted', 'ride_cancelled'].includes(a.type) ? (
                  <Link to={`/ride/${a.rideId}`}>{a.message}</Link>
                ) : (
                  <span>{a.message}</span>
                )}
                <div className="muted small">
                  {new Date(a.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
