import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { API_ENDPOINTS, VALIDATION_RULES } from '../shared/contracts';

/**
 * ResetPassword — Password reset page.
 * Used by:
 *   - Lecturers on first login (mustResetPassword = true)
 *   - Any user wanting to change their password
 *
 * Backend endpoint: POST /api/auth/reset-password { newPassword }
 */
export default function ResetPassword() {
  const { user, logout } = useAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const navigate = useNavigate();

  const isFirstLogin = user?.mustResetPassword;

  const validatePassword = (pw) => {
    const checks = [];
    if (pw.length < VALIDATION_RULES.password.minLength) checks.push('at least 8 characters');
    if (!/[A-Z]/.test(pw)) checks.push('one uppercase letter');
    if (!/[a-z]/.test(pw)) checks.push('one lowercase letter');
    if (/^\d/.test(pw) === false && !/\d/.test(pw)) checks.push('one digit');
    return checks;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    // Validate
    const checks = validatePassword(newPassword);
    if (checks.length > 0) {
      setError(`Password needs: ${checks.join(', ')}`);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiClient.post(API_ENDPOINTS.RESET_PASSWORD, { newPassword });
      if (res.status === 'success') {
        setSuccess(res.message || 'Password updated successfully!');
        if (isFirstLogin) {
          setTimeout(() => {
            logout();
            navigate('/login');
          }, 2500);
        }
      }
    } catch (err) {
      setError(err.message || 'Failed to reset password.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h1>{isFirstLogin ? 'Set New Password' : 'Change Password'}</h1>
        <p>
          {isFirstLogin
            ? 'You must change your temporary password before continuing.'
            : 'Enter a new password for your account.'}
        </p>
      </div>

      {isFirstLogin && (
        <div style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          border: '1px solid var(--accent-yellow)',
          color: 'var(--accent-yellow)',
          fontSize: '0.85rem',
          lineHeight: '1.6',
        }}>
          Your account was created with a temporary password. Please set a new password
          to continue. You will be logged out after the change.
        </div>
      )}

      {error && (
        <div className="form-error">
          {error}
        </div>
      )}

      {success && (
        <div style={{ color: 'var(--accent-green)', marginBottom: '1rem', border: '1px solid var(--accent-green)', padding: '0.75rem' }}>
          ✓ {success}
          {isFirstLogin && (
            <span style={{ display: 'block', marginTop: '0.5rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Redirecting to login...
            </span>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>New Password</label>
          <input
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
            placeholder="Enter new password"
          />
          <span style={{ color: 'var(--text-muted)', fontSize: '0.65rem', marginTop: '0.25rem', display: 'block' }}>
            Min 8 chars • 1 uppercase • 1 lowercase • 1 digit
          </span>
        </div>
        <div className="form-group">
          <label>Confirm Password</label>
          <input
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            placeholder="Confirm new password"
          />
          {confirmPassword && newPassword !== confirmPassword && (
            <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>
              Passwords do not match
            </span>
          )}
        </div>
        <button type="submit" className="btn" disabled={submitting}>
          <span>{submitting ? 'Updating...' : 'Update Password'}</span>
        </button>
      </form>

      {!isFirstLogin && (
        <div className="auth-links" style={{ marginTop: '1.5rem' }}>
          <button
            onClick={() => navigate('/')}
            style={{
              background: 'none', border: 'none', color: 'var(--text-muted)',
              cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', textDecoration: 'underline',
            }}
          >
            Cancel
          </button>
        </div>
      )}
    </div>
  );
}
