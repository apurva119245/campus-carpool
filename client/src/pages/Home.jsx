import { useState } from 'react';
import { Link } from 'react-router-dom';
import useRides from '../hooks/useRides';
import RideCard from '../components/RideCard';
import { useAuth } from '../context/AuthContext';

// Route "/": the rides feed with filters
export default function Home() {
  const { user } = useAuth();

  // "draft" is what is typed in the inputs; "filters" is what was last searched.
  // Only changing "filters" triggers a new API call inside useRides.
  const [draft, setDraft] = useState({ to: '', date: '' });
  const [filters, setFilters] = useState({ to: '', date: '' });

  // REACT: our custom hook does the fetching, loading and error handling
  const { rides, loading, error, refetch } = useRides(filters);

  function handleSearch(e) {
    e.preventDefault();
    setFilters({ to: draft.to.trim(), date: draft.date });
  }

  function handleClear() {
    setDraft({ to: '', date: '' });
    setFilters({ to: '', date: '' });
  }

  const hasFilters = filters.to || filters.date;

  return (
    <>
      <section className="hero">
        <div>
          <h1>
            {user.isNew ? 'Welcome' : 'Welcome back'}, {user.name.split(' ')[0]}
          </h1>
          <p className="muted">
            Find a ride and split the cost.
            {user.previousLoginAt && (
              <> Last login {new Date(user.previousLoginAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.</>
            )}
          </p>
        </div>
        <Link to="/post" className="btn btn-primary">+ Post a Ride</Link>
      </section>

      <form className="card filters" onSubmit={handleSearch}>
        <label className="field">
          <span>Going to</span>
          <input
            placeholder="e.g. Airport"
            value={draft.to}
            onChange={(e) => setDraft({ ...draft, to: e.target.value })}
          />
        </label>
        <label className="field">
          <span>Date</span>
          <input
            type="date"
            value={draft.date}
            onChange={(e) => setDraft({ ...draft, date: e.target.value })}
          />
        </label>
        <div className="filter-buttons">
          <button className="btn btn-primary" type="submit">Search</button>
          {hasFilters && (
            <button className="btn btn-ghost" type="button" onClick={handleClear}>Clear</button>
          )}
        </div>
      </form>

      {/* Loading, error, empty and success states */}
      {loading && <div className="loader">Loading rides…</div>}

      {!loading && error && (
        <div className="alert alert-error">
          {error} <button className="btn btn-sm btn-ghost" onClick={refetch}>Retry</button>
        </div>
      )}

      {!loading && !error && rides.length === 0 && (
        <div className="empty">
          <p>{hasFilters ? 'No rides match these filters.' : 'No rides posted yet.'}</p>
          <Link to="/post">Be the first to post one</Link>
        </div>
      )}

      {!loading && !error && rides.length > 0 && (
        <>
          <p className="muted small">{rides.length} ride{rides.length > 1 ? 's' : ''} found</p>
          <div className="ride-grid">
            {rides.map((ride) => (
              <RideCard key={ride._id} ride={ride} isMine={ride.posterPhone === user.phone} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
