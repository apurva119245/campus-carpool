import { Link } from 'react-router-dom';
import { formatDate, formatTime } from '../utils';

// REACT: a presentational component. Everything it shows comes in through props,
// so the same card can render any ride: <RideCard ride={ride} isMine={...} />
export default function RideCard({ ride, isMine = false }) {
  const isFull = ride.status === 'full';

  return (
    <Link to={`/ride/${ride._id}`} className={`card ride-card ${isFull ? 'is-full' : ''}`}>
      <div className="route">
        <span className="place">{ride.from}</span>
        <span className="arrow">→</span>
        <span className="place">{ride.to}</span>
      </div>

      <div className="ride-meta">
        <span>📅 {formatDate(ride.date)}</span>
        <span>🕒 {formatTime(ride.time)}</span>
      </div>

      <div className="ride-footer">
        <span className={`badge ${isFull ? 'badge-full' : 'badge-open'}`}>
          {isFull ? 'Full' : `${ride.seatsLeft} of ${ride.seatsTotal} seats left`}
        </span>
        <span className="price">₹{ride.costPerHead}<small>/head</small></span>
      </div>

      <div className="poster">
        {isMine ? <span className="badge badge-mine">Your ride</span> : <>Posted by {ride.posterName}</>}
      </div>
    </Link>
  );
}
