// AXIOS: one shared instance so every call uses the same base URL.
// The Express server runs on another port, which is why the server enables CORS.
import axios from 'axios';

export const STORAGE_KEY = 'campus-carpool-user';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
});

// AXIOS interceptor: runs before every request and attaches the login token,
// so Express (requireUser middleware) knows who is calling.
api.interceptors.request.use((config) => {
  try {
    const user = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (user?.token) config.headers.Authorization = `Bearer ${user.token}`;
  } catch {
    /* storage blocked: request goes without a token */
  }
  return config;
});

// AXIOS interceptor: if the server says 401 (not logged in / session ended),
// clear the saved user and go to the login page.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const isLoginCall = err.config?.url?.includes('/auth/login');
    if (err.response?.status === 401 && !isLoginCall) {
      try {
        localStorage.removeItem(STORAGE_KEY);
      } catch {
        /* ignore */
      }
      if (window.location.pathname !== '/login') window.location.assign('/login');
    }
    return Promise.reject(err);
  }
);

// Turn an Axios error into a readable message. The Express API always sends
// errors as JSON shaped like { error: '...' }.
export function getErrorMessage(err) {
  if (err.response?.data?.error) return err.response.data.error;
  if (err.request && !err.response) return 'Cannot reach the server. Is the Express API running?';
  return err.message || 'Something went wrong';
}

export default api;
