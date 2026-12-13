import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { isValidPhone } from '../utils';

// Route "/login": name + phone only. No password, no signup.
export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const goTo = location.state?.from || '/'; // page the user tried to open

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Already logged in? Skip this page.
  if (user) return <Navigate to={goTo} replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    const found = {};
    if (!name.trim()) found.name = 'Enter your name';
    if (!isValidPhone(phone)) found.phone = 'Phone must be exactly 10 digits';
    setErrors(found);
    if (Object.keys(found).length) return;

    setSubmitting(true);
    setServerError('');
    try {
      await login(name.trim(), phone);
      navigate(goTo, { replace: true });
    } catch (err) {
      setServerError(err.message);
      setSubmitting(false);
    }
  }

  return (
    <div className="login-wrap">
      <form className="card login-card form" onSubmit={handleSubmit} noValidate>
        <div className="login-head">
          <div className="login-icon">🚗</div>
          <h1>Campus Carpool</h1>
          <p className="muted">Log in with your name and phone. No signup needed.</p>
        </div>

        <label className="field">
          <span>Your name</span>
          <input
            value={name}
            autoFocus
            placeholder="Full name"
            className={errors.name ? 'invalid' : ''}
            onChange={(e) => setName(e.target.value)}
          />
          {errors.name && <small className="field-error">{errors.name}</small>}
        </label>

        <label className="field">
          <span>Phone number</span>
          <input
            value={phone}
            inputMode="numeric"
            maxLength={10}
            placeholder="10 digits"
            className={errors.phone ? 'invalid' : ''}
            onChange={(e) => setPhone(e.target.value)}
          />
          {errors.phone && <small className="field-error">{errors.phone}</small>}
        </label>

        {serverError && <div className="alert alert-error">{serverError}</div>}

        <button className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Logging in…' : 'Log in'}
        </button>
        <p className="muted small center">
          First time? Just log in and your account is created. After that, always use the same number.
        </p>
      </form>
    </div>
  );
}
