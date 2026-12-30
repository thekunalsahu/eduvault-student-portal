import { useState } from 'react';
import { resetStudentPassword } from '../api.js';
import { Icon } from './Icons.jsx';

export default function ForgotPasswordModal({ initialEmail = '', onClose, onSuccess }) {
  const [form, setForm] = useState({
    email: initialEmail,
    dob: '',
    phone: '',
    new_password: '',
  });
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  function handleChange(e) {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.email.trim() || !form.dob || !form.phone.trim() || !form.new_password) {
      setError('Please fill in all fields to verify your identity.');
      return;
    }
    if (form.new_password.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await resetStudentPassword(form);
      onSuccess(res.message, form.email.trim().toLowerCase());
    } catch (err) {
      setError(err.message || 'Verification failed. Please check your details.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-panel auth-modal" onClick={(e) => e.stopPropagation()}>
        <div className="auth-modal-header">
          <div className="auth-modal-title">
            <Icon name="key" size={18} />
            <h3>Reset Student Password</h3>
          </div>
          <button type="button" className="icon-btn light" onClick={onClose} aria-label="Close">
            <Icon name="x" size={18} />
          </button>
        </div>

        <form className="auth-modal-body" onSubmit={handleSubmit} noValidate>
          <p className="modal-intro">
            Verify yourself using your registered email, date of birth, and 10-digit phone number
            to set a new password.
          </p>

          {error && (
            <div className="inline-alert error">
              <Icon name="alert" size={15} />
              <span>{error}</span>
            </div>
          )}

          <div className="auth-field">
            <label htmlFor="reset-email">Registered Email</label>
            <input
              id="reset-email"
              name="email"
              type="email"
              placeholder="student@example.com"
              value={form.email}
              onChange={handleChange}
            />
          </div>

          <div className="auth-modal-row">
            <div className="auth-field">
              <label htmlFor="reset-dob">Date of Birth</label>
              <input id="reset-dob" name="dob" type="date" value={form.dob} onChange={handleChange} />
            </div>

            <div className="auth-field">
              <label htmlFor="reset-phone">Phone Number</label>
              <input
                id="reset-phone"
                name="phone"
                type="tel"
                maxLength={12}
                placeholder="9876543210"
                value={form.phone}
                onChange={handleChange}
              />
            </div>
          </div>

          <div className="auth-field">
            <label htmlFor="reset-password">New Password</label>
            <div className="password-wrap">
              <input
                id="reset-password"
                name="new_password"
                type={showPw ? 'text' : 'password'}
                placeholder="Minimum 6 characters"
                value={form.new_password}
                onChange={handleChange}
              />
              <button
                type="button"
                className="pw-eye-btn"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
              >
                <Icon name={showPw ? 'eye-off' : 'eye'} size={16} />
              </button>
            </div>
          </div>

          <div className="auth-modal-actions">
            <button type="button" className="btn btn-secondary" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="btn btn-purple" disabled={loading}>
              {loading ? (
                <>
                  <span className="spinner" /> Verifying...
                </>
              ) : (
                'Verify & Reset Password'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
