import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// REACT ROUTER: NavLink is a Link that adds an "active" class when its route is open.
export default function Navbar() {
  const { user, logout } = useAuth(); // logged-in user from context
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate('/login');
  }

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="brand">
          <span className="brand-icon">🚗</span> Campus Carpool
        </Link>

        {/* Conditional rendering: links only when someone is logged in */}
        {user && (
          <nav className="nav-links">
            <NavLink to="/" end>Rides</NavLink>
            <NavLink to="/post">Post a Ride</NavLink>
            <NavLink to="/my-rides">My Rides</NavLink>
            <NavLink to="/my-requests">My Requests</NavLink>
            <NavLink to="/activity">Activity</NavLink>
            <span className="nav-user" title={user.phone}>
              <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
              <span className="nav-user-name">{user.name.split(' ')[0]}</span>
            </span>
            <button className="btn btn-sm btn-ghost" onClick={handleLogout}>Log out</button>
          </nav>
        )}
      </div>
    </header>
  );
}
