import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// REACT ROUTER: wraps pages that need a logged-in user.
// If nobody is logged in, <Navigate> redirects to /login and remembers
// where the user was heading, so Login can send them back afterwards.
export default function ProtectedRoute({ children }) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}
