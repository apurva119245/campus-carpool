import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import RideForm from '../components/RideForm';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

// Route "/edit/:id": load a ride, then reuse RideForm to update it
export default function EditRide() {
  const { id } = useParams(); // REACT ROUTER: read :id from the URL
  const navigate = useNavigate();
  const { user } = useAuth();

  const [ride, setRide] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // REACT: fetch the ride once when the page opens (or if the id changes)
  useEffect(() => {
    api
      .get(`/rides/${id}`)
      .then((res) => setRide(res.data))
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  async function handleUpdate(values) {
    try {
      // AXIOS: PUT /api/rides/:id. The server checks the token belongs to the poster.
      await api.put(`/rides/${id}`, values);
      navigate(`/ride/${id}`);
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  if (loading) return <div className="loader">Loading ride…</div>;
  if (error) return <div className="alert alert-error">{error}</div>;
  if (ride.posterPhone !== user.phone) {
    return (
      <div className="empty">
        <div className="alert alert-error">Only the person who posted this ride can edit it.</div>
        <Link to={`/ride/${id}`}>← Back to ride</Link>
      </div>
    );
  }

  return (
    <>
      <Link to={`/ride/${id}`} className="back-link">← Back to ride</Link>
      <h1>Edit Ride</h1>
      <RideForm initialValues={ride} onSubmit={handleUpdate} submitLabel="Save Changes" isEdit postingAs={user} />
    </>
  );
}
