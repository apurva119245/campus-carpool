// REACT: a custom hook. Any function starting with "use" that calls other hooks.
// It hides the fetch + loading + error logic so the Home page stays short:
//   const { rides, loading, error } = useRides({ to, date });
import { useCallback, useEffect, useState } from 'react';
import api, { getErrorMessage } from '../api';

export default function useRides({ to = '', date = '' } = {}) {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // useCallback keeps the same function until the filters change
  const fetchRides = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      // AXIOS: GET /api/rides?to=...&date=...  (empty filters are left out)
      const params = {};
      if (to) params.to = to;
      if (date) params.date = date;
      const res = await api.get('/rides', { params });
      setRides(res.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [to, date]);

  // REACT: useEffect runs after render, and again whenever fetchRides changes
  // (that is, whenever the filters change).
  useEffect(() => {
    fetchRides();
  }, [fetchRides]);

  return { rides, loading, error, refetch: fetchRides };
}
