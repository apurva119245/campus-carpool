import { Routes, Route, Link } from 'react-router-dom';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Login from './pages/Login';
import Home from './pages/Home';
import PostRide from './pages/PostRide';
import RideDetails from './pages/RideDetails';
import EditRide from './pages/EditRide';
import MyRequests from './pages/MyRequests';
import MyRides from './pages/MyRides';
import Activity from './pages/Activity';

// Wrap a page so it is only reachable when logged in
const protect = (page) => <ProtectedRoute>{page}</ProtectedRoute>;

// REACT ROUTER: each <Route> maps a URL path to a page component.
// ":id" is a URL parameter, read inside the page with useParams().
export default function App() {
  return (
    <>
      <Navbar />
      <main className="container">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={protect(<Home />)} />
          <Route path="/post" element={protect(<PostRide />)} />
          <Route path="/ride/:id" element={protect(<RideDetails />)} />
          <Route path="/edit/:id" element={protect(<EditRide />)} />
          <Route path="/my-rides" element={protect(<MyRides />)} />
          <Route path="/my-requests" element={protect(<MyRequests />)} />
          <Route path="/activity" element={protect(<Activity />)} />
          <Route
            path="*"
            element={
              <div className="empty">
                <h2>Page not found</h2>
                <Link to="/">Back to rides</Link>
              </div>
            }
          />
        </Routes>
      </main>
    </>
  );
}
