import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import apiClient from '../api/client';
import { API_ENDPOINTS } from '../shared/contracts';
import { setAccessToken } from '../api/client';

/**
 * Login — Handles the complete authentication flow:
 *   1. Email + Password submission
 *   2. If backend responds with requiresOtp (admin 2FA) → show OTP step
 *   3. If direct login → store token, redirect to dashboard
 */
export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // 2FA flow state
  const [requiresOtp, setRequiresOtp] = useState(false);
  const [otpEmail, setOtpEmail] = useState('');
  const [resendMessage, setResendMessage] = useState(null);

  const { login, setUser } = useAuth();
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await login({ email, password });

      if (response?.data?.requiresOtp) {
        // Admin 2FA — show OTP input
        setRequiresOtp(true);
        setOtpEmail(response.data.email || email);
        setSubmitting(false);
        return;
      }

      // Check if user needs password reset (lecturer first login)
      if (response?.data?.user?.mustResetPassword) {
        navigate('/reset-password');
      } else {
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const response = await apiClient.post(API_ENDPOINTS.VERIFY_LOGIN_OTP, {
        email: otpEmail,
        otp,
      });

      if (response.status === 'success' && response.data) {
        if (response.data.accessToken) {
          setAccessToken(response.data.accessToken);
        }
        if (response.data.user) {
          setUser(response.data.user);
        }
        navigate('/');
      }
    } catch (err) {
      setError(err.message || 'Invalid verification code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    setResendMessage(null);
    try {
      await apiClient.post(API_ENDPOINTS.RESEND_OTP, { email: otpEmail });
      setResendMessage('A new code has been sent to your email.');
    } catch (err) {
      setResendMessage(err.message || 'Failed to resend code.');
    }
  };

  // ── OTP Verification Step (Admin 2FA) ──
  if (requiresOtp) {
    return (
      <div className="auth-container">
        <div className="auth-header">
          <h1>Admin Verification</h1>
          <p>Two-factor authentication required</p>
        </div>

        <div style={{
          padding: '1rem',
          marginBottom: '1.5rem',
          border: '1px solid var(--accent-yellow)',
          color: 'var(--accent-yellow)',
          fontSize: '0.85rem',
          lineHeight: '1.6',
        }}>
          A 6-digit verification code has been sent to <strong>{otpEmail}</strong>.
          Enter it below to complete login.
        </div>

        {error && (
          <div className="form-error">
            {error}
          </div>
        )}

        {resendMessage && (
          <div style={{
            color: 'var(--accent-green)',
            marginBottom: '1rem',
            border: '1px solid var(--accent-green)',
            padding: '0.5rem',
            fontSize: '0.85rem',
          }}>
            {resendMessage}
          </div>
        )}

        <form onSubmit={handleVerifyOtp}>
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
            <span>{submitting ? 'Verifying...' : 'Verify & Log In'}</span>
          </button>
        </form>

        <div className="auth-links" style={{ marginTop: '1.5rem' }}>
          <button
            onClick={handleResendOtp}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--accent-green)',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
              textDecoration: 'underline',
            }}
          >
            Resend Code
          </button>
          <span style={{ margin: '0 0.5rem', color: 'var(--text-muted)' }}>·</span>
          <button
            onClick={() => { setRequiresOtp(false); setOtp(''); setError(null); }}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--text-muted)',
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
              fontSize: '0.85rem',
              textDecoration: 'underline',
            }}
          >
            Back to Login
          </button>
        </div>
      </div>
    );
  }

  // ── Default Login Form ──
  return (
    <div className="auth-container">
      <div className="auth-header">
        <h1>Welcome Back</h1>
        <p>Log in to your Ushirika account</p>
      </div>

      {error && (
        <div className="form-error">
          {error}
        </div>
      )}

      <form onSubmit={handleLogin}>
        <div className="form-group">
          <label>Email Address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            placeholder="e.g. you@student.cuk.ac.ke"
          />
        </div>
        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="Enter your password"
          />
        </div>
        <button type="submit" className="btn" disabled={submitting}>
          <span>{submitting ? 'Logging in...' : 'Log In'}</span>
        </button>
      </form>

      <div className="auth-links">
        Don't have an account? <Link to="/register">Create one</Link>
      </div>
    </div>
  );
}
