import { useState } from 'react';
import { todayYMD } from '../utils';

const EMPTY = { from: '', to: '', date: '', time: '', seatsTotal: '', costPerHead: '' };

// Client-side validation. Returns { fieldName: 'message' } for every problem found.
function validate(v, isEdit) {
  const errors = {};
  if (!v.from.trim()) errors.from = 'Where are you leaving from?';
  if (!v.to.trim()) errors.to = 'Where are you going?';
  if (v.from.trim() && v.from.trim().toLowerCase() === v.to.trim().toLowerCase())
    errors.to = 'Destination must differ from the start';
  if (!v.date) errors.date = 'Pick a date';
  else if (!isEdit && v.date < todayYMD()) errors.date = 'Date cannot be in the past';
  if (!v.time) errors.time = 'Pick a time';

  const seats = Number(v.seatsTotal);
  if (v.seatsTotal === '' || !Number.isInteger(seats) || seats < 1 || seats > 8)
    errors.seatsTotal = 'Seats must be a whole number from 1 to 8';

  const cost = Number(v.costPerHead);
  if (v.costPerHead === '' || Number.isNaN(cost) || cost < 0)
    errors.costPerHead = 'Enter a cost of 0 or more';
  return errors;
}

// REACT: one form component reused by two pages.
//   PostRide passes no initialValues;  EditRide passes the ride it loaded.
//   Each page passes its own onSubmit (POST vs PUT), so the form doesn't care which it is.
//   The poster's name/phone come from the logged-in user, so they aren't form fields.
export default function RideForm({ initialValues, onSubmit, submitLabel = 'Save', isEdit = false, postingAs }) {
  // REACT: useState holds the form values. The initializer runs only on first render.
  const [values, setValues] = useState(() => {
    const start = { ...EMPTY };
    for (const key of Object.keys(EMPTY)) {
      if (initialValues?.[key] !== undefined) start[key] = String(initialValues[key]);
    }
    return start;
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // One change handler for every input, keyed by the input's "name" attribute
  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: undefined })); // clear that field's error
  }

  async function handleSubmit(e) {
    e.preventDefault(); // stop the browser's full-page form submit
    const found = validate(values, isEdit);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSubmitting(true);
    setServerError('');
    try {
      await onSubmit({
        from: values.from.trim(),
        to: values.to.trim(),
        date: values.date,
        time: values.time,
        seatsTotal: Number(values.seatsTotal),
        costPerHead: Number(values.costPerHead),
      });
    } catch (err) {
      setServerError(err.message); // the page rethrows a readable message
      setSubmitting(false);
    }
  }

  // Small helper so every field renders label + input + error the same way
  const field = (name, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input
        name={name}
        value={values[name]}
        onChange={handleChange}
        className={errors[name] ? 'invalid' : ''}
        {...props}
      />
      {errors[name] && <small className="field-error">{errors[name]}</small>}
    </label>
  );

  return (
    <form className="card form" onSubmit={handleSubmit} noValidate>
      <div className="grid-2">
        {field('from', 'From', { placeholder: 'e.g. Main Gate' })}
        {field('to', 'To', { placeholder: 'e.g. Airport' })}
        {field('date', 'Date', { type: 'date', min: isEdit ? undefined : todayYMD() })}
        {field('time', 'Time', { type: 'time' })}
        {field('seatsTotal', 'Total seats', { type: 'number', min: 1, max: 8, placeholder: '1 to 8' })}
        {field('costPerHead', 'Cost per head (₹)', { type: 'number', min: 0, placeholder: 'e.g. 150' })}
      </div>

      {postingAs && (
        <p className="muted small">
          Posting as <strong>{postingAs.name}</strong> · 📞 {postingAs.phone}
        </p>
      )}

      {serverError && <div className="alert alert-error">{serverError}</div>}

      <button className="btn btn-primary" type="submit" disabled={submitting}>
        {submitting ? 'Saving…' : submitLabel}
      </button>
    </form>
  );
}
