import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import apiClient from '../api/client';
import { API_ENDPOINTS } from '../shared/contracts';

/**
 * VerifyOtp — Email verification page after student registration.
 *
 * Flow: Register → redirect here with ?email=... → enter 6-digit OTP → verified → login
 *
 * Backend endpoints used:
 *   POST /api/auth/verify-otp   { email, otp }
 *   POST /api/auth/resend-otp   { email }
 */
export default function VerifyOtp() {
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get('email') || '';

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState('');
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [resendMessage, setResendMessage] = useState(null);
  const navigate = useNavigate();

  const handleVerify = async (e) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSubmitting(true);

    try {
      const response = await apiClient.post(API_ENDPOINTS.VERIFY_OTP, { email, otp });
      if (response.status === 'success') {
        setSuccess(response.message || 'Email verified! Redirecting to login...');
        setTimeout(() => navigate('/login'), 2500);
      }
    } catch (err) {
      setError(err.message || 'Verification failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    setResendMessage(null);
    setError(null);
    try {
      const response = await apiClient.post(API_ENDPOINTS.RESEND_OTP, { email });
      setResendMessage(response.message || 'A new code has been sent.');
    } catch (err) {
      setError(err.message || 'Failed to resend verification code.');
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h1>Verify Your Email</h1>
        <p>Enter the 6-digit code sent to your email</p>
      </div>

      <div style={{
        padding: '1rem',
        marginBottom: '1.5rem',
        border: '1px solid var(--accent-yellow)',
        color: 'var(--accent-yellow)',
        fontSize: '0.85rem',
        lineHeight: '1.6',
      }}>
        A verification code was sent to your university email during registration.
        Enter it below to activate your account.
      </div>

      {error && (
        <div className="form-error">
          {error}
        </div>
      )}

      {success && (
        <div style={{ color: 'var(--accent-green)', marginBottom: '1rem', border: '1px solid var(--accent-green)', padding: '0.75rem' }}>
          ✓ {success}
        </div>
      )}

      {resendMessage && (
        <div style={{ color: 'var(--accent-green)', marginBottom: '1rem', border: '1px solid var(--accent-green)', padding: '0.5rem', fontSize: '0.85rem' }}>
          {resendMessage}
        </div>
      )}

      <form onSubmit={handleVerify}>
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="your.email@student.cuk.ac.ke"
          />
        </div>
        <div className="form-group">
          <label>Verification Code</label>
          <input
            type="text"
            value={otp}
            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
            required
            placeholder="000000"
            maxLength={6}
            style={{ fontSize: '1.5rem', letterSpacing: '0.3em', textAlign: 'center' }}
            autoFocus
          />
        </div>
        <button type="submit" className="btn" disabled={submitting || otp.length !== 6}>
          <span>{submitting ? 'Verifying...' : 'Verify Email'}</span>
        </button>
      </form>

      <div className="auth-links" style={{ marginTop: '1.5rem' }}>
        <button
          onClick={handleResend}
          style={{
            background: 'none', border: 'none', color: 'var(--accent-green)',
            cursor: 'pointer', fontFamily: 'var(--font-mono)', fontSize: '0.85rem', textDecoration: 'underline',
          }}
        >
          Resend Code
        </button>
        <span style={{ margin: '0 0.75rem', color: 'var(--text-muted)' }}>·</span>
        <Link to="/login">Back to Login</Link>
      </div>
    </div>
  );
}
