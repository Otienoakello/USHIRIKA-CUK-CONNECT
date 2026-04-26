import React, { useState, useMemo } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Link, useNavigate } from 'react-router-dom';

// Client-side validation mirroring backend Zod rules
const validateForm = (data) => {
  const errors = {};

  // Name
  if (!data.name || data.name.trim().length < 2) {
    errors.name = 'Name must be at least 2 characters';
  }

  // Email — any valid email
  if (!data.email) {
    errors.email = 'Email is required';
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
    errors.email = 'Please enter a valid email address';
  }

  // Password strength
  if (!data.password) {
    errors.password = 'Password is required';
  } else {
    const checks = [];
    if (data.password.length < 8) checks.push('at least 8 characters');
    if (!/[A-Z]/.test(data.password)) checks.push('one uppercase letter');
    if (!/[a-z]/.test(data.password)) checks.push('one lowercase letter');
    if (!/\d/.test(data.password)) checks.push('one digit');
    if (checks.length > 0) {
      errors.password = `Password needs: ${checks.join(', ')}`;
    }
  }

  // Registration number — just required, any format
  if (!data.registrationNumber || data.registrationNumber.trim().length < 1) {
    errors.registrationNumber = 'Registration number is required';
  }

  return errors;
};

const getPasswordStrength = (password) => {
  if (!password) return { level: 0, label: '', color: '' };
  let score = 0;
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[a-z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  if (score <= 2) return { level: score, label: 'WEAK', color: 'var(--accent-red)' };
  if (score <= 4) return { level: score, label: 'MODERATE', color: '#f5a623' };
  return { level: score, label: 'STRONG', color: 'var(--accent-green)' };
};

export default function Register() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    registrationNumber: '',
  });
  const [serverError, setServerError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const passwordStrength = useMemo(() => getPasswordStrength(formData.password), [formData.password]);

  const handleChange = (e) => {
    const updated = { ...formData, [e.target.name]: e.target.value };
    setFormData(updated);
    // Clear field error when user starts typing
    if (fieldErrors[e.target.name]) {
      setFieldErrors({ ...fieldErrors, [e.target.name]: null });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError(null);

    // Client-side validation
    const localErrors = validateForm(formData);
    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }
    setFieldErrors({});
    setSubmitting(true);

    try {
      const response = await register(formData);
      if (response.status === 'success') {
        navigate(`/verify-otp?email=${encodeURIComponent(formData.email)}`);
      }
    } catch (err) {
      console.error(err);
      if (err.errors && Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach(er => {
          mapped[er.field] = er.message;
        });
        setFieldErrors(mapped);
        setServerError('Please fix the errors below.');
      } else {
        setServerError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const fieldStyle = (name) => ({
    borderColor: fieldErrors[name] ? 'var(--accent-red)' : undefined,
  });

  return (
    <div className="auth-container">
      <div className="auth-header">
        <h1>Create Account</h1>
        <p>Join the CUK student-lecturer platform</p>
      </div>

      {serverError && (
        <div className="form-error">
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label>Full Name</label>
          <input
            type="text"
            name="name"
            value={formData.name}
            onChange={handleChange}
            required
            placeholder="e.g. John Kamau"
            style={fieldStyle('name')}
          />
          {fieldErrors.name && <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>{fieldErrors.name}</span>}
        </div>

        <div className="form-group">
          <label>University Email</label>
          <input
            type="email"
            name="email"
            value={formData.email}
            onChange={handleChange}
            required
            placeholder="e.g. john@email.com"
            style={fieldStyle('email')}
          />
          {fieldErrors.email && <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>{fieldErrors.email}</span>}
          {!fieldErrors.email && (
            <span className="char-hint">
              Enter a valid email address
            </span>
          )}
        </div>

        <div className="form-group">
          <label>Registration Number</label>
          <input
            type="text"
            name="registrationNumber"
            value={formData.registrationNumber}
            onChange={handleChange}
            required
            placeholder="e.g. BCSC01/0049/2021"
            style={fieldStyle('registrationNumber')}
          />
          {fieldErrors.registrationNumber && <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem' }}>{fieldErrors.registrationNumber}</span>}
        </div>

        <div className="form-group">
          <label>Password</label>
          <input
            type="password"
            name="password"
            value={formData.password}
            onChange={handleChange}
            required
            placeholder="Create a strong password"
            style={fieldStyle('password')}
          />
          {fieldErrors.password && <span style={{ color: 'var(--accent-red)', fontSize: '0.75rem', display: 'block', marginTop: '0.25rem' }}>{fieldErrors.password}</span>}
          {formData.password && (
            <div style={{ marginTop: '0.5rem' }}>
              <div style={{ display: 'flex', gap: '3px', marginBottom: '0.25rem' }}>
                {[1, 2, 3, 4, 5, 6].map(i => (
                  <div key={i} style={{
                    height: '3px',
                    flex: 1,
                    background: i <= passwordStrength.level ? passwordStrength.color : 'var(--border)',
                    transition: 'background 0.2s ease',
                  }} />
                ))}
              </div>
              <span style={{ fontSize: '0.7rem', color: passwordStrength.color, fontWeight: 'bold' }}>
                {passwordStrength.label}
              </span>
            </div>
          )}
          <span className="char-hint">
            Min 8 characters · 1 uppercase · 1 lowercase · 1 digit
          </span>
        </div>

        <button type="submit" className="btn" disabled={submitting}>
          <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
        </button>
      </form>

      <div className="auth-links">
        Already have an account? <Link to="/login">Log in</Link>
      </div>
    </div>
  );
}
