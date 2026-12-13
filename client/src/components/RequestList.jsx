// REACT: shows the seat requests for a ride.
// Props:
//   requests  - array from GET /api/requests?rideId=
//   isPoster  - true when the viewer proved they posted the ride (shows phones + buttons)
//   onDecide  - callback(requestId, 'approved' | 'rejected'), owned by the parent page
//   busyId    - id of the request currently being updated (disables its buttons)
//   noSeatsLeft - hides the Approve button once the ride is full
export default function RequestList({ requests, isPoster, onDecide, busyId, noSeatsLeft }) {
  if (requests.length === 0) {
    return <p className="muted">No seat requests yet.</p>;
  }

  return (
    <ul className="request-list">
      {/* REACT: render a list with .map(); each item needs a unique "key" */}
      {requests.map((r) => (
        <li key={r._id} className="request-item">
          <div>
            <strong>{r.requesterName}</strong>
            {isPoster && <div className="muted small">📞 {r.requesterPhone}</div>}
            <div className="muted small">
              {new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
            </div>
          </div>

          <div className="request-actions">
            <span className={`badge badge-${r.status}`}>{r.status}</span>

            {/* Conditional rendering: buttons only for the poster, only on pending requests */}
            {isPoster && r.status === 'pending' && (
              <>
                {!noSeatsLeft && (
                  <button
                    className="btn btn-sm btn-success"
                    disabled={busyId === r._id}
                    onClick={() => onDecide(r._id, 'approved')}
                  >
                    Approve
                  </button>
                )}
                <button
                  className="btn btn-sm btn-danger-outline"
                  disabled={busyId === r._id}
                  onClick={() => onDecide(r._id, 'rejected')}
                >
                  Reject
                </button>
              </>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}
