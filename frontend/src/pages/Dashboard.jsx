import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../api/client';
import { API_ENDPOINTS, buildUrl } from '../shared/contracts';
import { Link, useNavigate } from 'react-router-dom';
import { BookOpen, Users, LogIn, CheckCircle } from 'lucide-react';

export default function Dashboard() {
  const { user } = useAuth();
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(null);
  const [enrollMessage, setEnrollMessage] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchUnits = async () => {
      try {
        const response = await apiClient.get(API_ENDPOINTS.LIST_UNITS);
        if (response.status === 'success') {
          setUnits(response.data?.units || response.data || []);
        }
      } catch (e) {
        console.error('Error fetching units', e);
      } finally {
        setLoading(false);
      }
    };
    fetchUnits();
  }, []);

  const handleEnroll = async (unitId) => {
    setEnrolling(unitId);
    setEnrollMessage(null);
    try {
      const url = buildUrl(API_ENDPOINTS.ENROLL_UNIT, { unitId });
      const res = await apiClient.post(url);
      if (res.status === 'success') {
        setEnrollMessage({ type: 'success', text: 'Enrolled successfully!' });
        // Update local state to reflect enrollment immediately
        setUnits((prev) =>
          prev.map((u) =>
            u._id === unitId ? { ...u, isEnrolled: true, enrollmentCount: (u.enrollmentCount || 0) + 1 } : u
          )
        );
      }
    } catch (err) {
      if (err.message?.includes('already enrolled')) {
        // Mark as enrolled in local state too
        setUnits((prev) =>
          prev.map((u) => (u._id === unitId ? { ...u, isEnrolled: true } : u))
        );
      } else {
        setEnrollMessage({ type: 'error', text: err.message || 'Enrollment failed.' });
      }
    } finally {
      setEnrolling(null);
    }
  };

  if (!user) {
    return <div className="loading-screen">Loading...</div>;
  }

  return (
    <div>
      <div className="dashboard-header">
        <div>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>Dashboard</h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Welcome, {user?.pseudonym} · <span style={{ textTransform: 'uppercase' }}>{user?.role}</span>
          </p>
        </div>
      </div>

      {/* Enrollment feedback */}
      {enrollMessage && (
        <div style={{
          padding: '0.75rem',
          marginBottom: '1.5rem',
          border: `1px solid ${enrollMessage.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)'}`,
          color: enrollMessage.type === 'success' ? 'var(--accent-green)' : 'var(--accent-red)',
          fontSize: '0.85rem',
        }}>
          {enrollMessage.type === 'success' ? '✓' : '✗'} {enrollMessage.text}
        </div>
      )}

      {/* Admin Quick Access Panel */}
      {user.role === 'admin' && (
        <div style={{
          border: '1px solid var(--accent-yellow)',
          padding: '1.5rem',
          marginBottom: '2rem',
          background: 'rgba(245, 166, 35, 0.05)',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <h2 style={{ fontSize: '1rem', color: 'var(--accent-yellow)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              ⚡ Admin Controls
            </h2>
            <Link
              to="/admin"
              className="btn"
              style={{ width: 'auto', padding: '0.6rem 1.5rem', fontSize: '0.8rem', background: 'var(--accent-yellow)', color: '#000' }}
            >
              <span>Open Admin Panel →</span>
            </Link>
          </div>
          <div style={{ display: 'flex', gap: '2rem', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            <span>Role: <strong style={{ color: 'var(--accent-yellow)' }}>Super Admin</strong></span>
            <span>Email: <strong>{user.email}</strong></span>
            <span>Active Units: <strong style={{ color: 'var(--accent-green)' }}>{units.length}</strong></span>
          </div>
        </div>
      )}

      <div style={{ marginBottom: '2rem' }}>
        <h2 style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>
          <BookOpen size={18} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
          Your Units
        </h2>
      </div>

      {loading ? (
        <div className="loading-state">Loading units...</div>
      ) : units.length === 0 ? (
        <div className="empty-state">
          No units available yet.
          {user.role === 'admin' && (
            <div style={{ marginTop: '1rem' }}>
              <Link to="/admin" className="btn" style={{ width: 'auto', display: 'inline-block', padding: '0.75rem 1.5rem' }}>
                <span>Create Units →</span>
              </Link>
            </div>
          )}
        </div>
      ) : (
        <div className="grid">
          {units.map((unit) => (
            <div key={unit._id} className="unit-card" style={{ cursor: 'default' }}>
              <span className="code">{unit.code}</span>
              <h2>{unit.name || unit.title}</h2>
              {unit.description && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.5rem', lineHeight: '1.5' }}>
                  {unit.description.length > 100 ? `${unit.description.substring(0, 100)}...` : unit.description}
                </p>
              )}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.75rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                <Users size={12} />
                <span>{unit.enrollmentCount || 0} enrolled</span>
                {unit.lecturerId && (
                  <>
                    <span>·</span>
                    <span>{unit.lecturerId.name || unit.lecturerId.pseudonym || 'Assigned'}</span>
                  </>
                )}
              </div>
              <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem' }}>
                <Link
                  to={`/units/${unit._id}`}
                  className="btn"
                  style={{ flex: 1, padding: '0.6rem', textAlign: 'center', fontSize: '0.8rem' }}
                >
                  <span>Open →</span>
                </Link>
                {unit.isEnrolled ? (
                  <span
                    className="btn btn-secondary"
                    style={{
                      padding: '0.6rem 1rem',
                      fontSize: '0.75rem',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.35rem',
                      background: 'rgba(0, 200, 83, 0.1)',
                      border: '1px solid var(--accent-green)',
                      color: 'var(--accent-green)',
                      cursor: 'default',
                      pointerEvents: 'none',
                    }}
                  >
                    <CheckCircle size={12} />
                    <span>Enrolled</span>
                  </span>
                ) : (
                  <button
                    onClick={(e) => { e.preventDefault(); handleEnroll(unit._id); }}
                    className="btn btn-secondary"
                    disabled={enrolling === unit._id}
                    style={{ padding: '0.6rem 1rem', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                  >
                    <LogIn size={12} />
                    <span>{enrolling === unit._id ? '...' : 'Enroll Me'}</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
