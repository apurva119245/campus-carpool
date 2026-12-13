import { useNavigate } from 'react-router-dom';
import RideForm from '../components/RideForm';
import api, { getErrorMessage } from '../api';
import { useAuth } from '../context/AuthContext';

// Route "/post": create a ride
export default function PostRide() {
  // REACT ROUTER: useNavigate gives a function to change page from code
  const navigate = useNavigate();
  const { user } = useAuth();

  async function handleCreate(values) {
    try {
      // AXIOS: POST /api/rides. The server sets the poster from the login token.
      const res = await api.post('/rides', values);
      navigate(`/ride/${res.data._id}`); // go to the new ride's page
    } catch (err) {
      throw new Error(getErrorMessage(err)); // RideForm shows this message
    }
  }

  return (
    <>
      <h1>Post a Ride</h1>
      <p className="muted">Fill in your trip and students can request a seat.</p>
      <RideForm onSubmit={handleCreate} submitLabel="Post Ride" postingAs={user} />
    </>
  );
}
