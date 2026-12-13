// REACT: Context shares the logged-in user with every component, without
// passing it down through props on every level ("prop drilling").
import { createContext, useContext, useState } from 'react';
import api, { getErrorMessage, STORAGE_KEY } from '../api';

const AuthContext = createContext(null);

// Read the saved user so a page refresh keeps you logged in.
// Storage can be blocked in some browsers, hence the try/catch.
function loadUser() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return saved?.token ? saved : null; // older saves without a token don't count
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(loadUser);

  // No signup: the server creates the user the first time, and after that
  // only accepts the same name + phone pair.
  async function login(name, phone) {
    try {
      const res = await api.post('/auth/login', { name, phone });
      // res.data = { name, phone, token, isNew, previousLoginAt }
      setUser(res.data);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(res.data));
      } catch {
        /* still logged in for this tab */
      }
    } catch (err) {
      throw new Error(getErrorMessage(err));
    }
  }

  // Logging out only forgets the session. Rides, requests and activity stay in MongoDB.
  async function logout() {
    try {
      await api.post('/auth/logout');
    } catch {
      /* already logged out on the server */
    }
    setUser(null);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  // Everything inside <AuthProvider> can read this value
  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

// REACT: useContext reads the nearest Provider's value.
// Usage in any component:  const { user, logout } = useAuth();
export function useAuth() {
  return useContext(AuthContext);
}
