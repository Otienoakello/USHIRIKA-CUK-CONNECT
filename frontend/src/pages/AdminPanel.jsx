import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../contexts/AuthContext';
import apiClient from '../api/client';
import { API_ENDPOINTS } from '../shared/contracts';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, UserPlus, BookOpen, Users, Shield,
  BarChart3, MessageSquare, Award, GraduationCap, User
} from 'lucide-react';

/**
 * AdminPanel — Enhanced admin dashboard with platform stats,
 * user management, and unit creation.
 */
export default function AdminPanel() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  // ── Stats ──
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);

  // ── Create Lecturer State ──
  const [lecturerForm, setLecturerForm] = useState({ name: '', email: '' });
  const [lecturerMsg, setLecturerMsg] = useState(null);
  const [lecturerLoading, setLecturerLoading] = useState(false);

  // ── Create Unit State ──
  const [unitForm, setUnitForm] = useState({
    code: '', name: '', description: '', lecturerId: '', courseCode: '', semester: '',
  });
  const [unitMsg, setUnitMsg] = useState(null);
  const [unitLoading, setUnitLoading] = useState(false);

  // ── User List State ──
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userFilter, setUserFilter] = useState('');
  const [usersPage, setUsersPage] = useState(1);
  const [usersMeta, setUsersMeta] = useState({ total: 0, totalPages: 1 });

  // ── Lecturers (for unit assignment dropdown) ──
  const [lecturers, setLecturers] = useState([]);

  // ── Time formatter ──
  const timeAgo = (dateStr) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    return `${days}d ago`;
  };

  // Fetch platform stats
  const fetchStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await apiClient.get(API_ENDPOINTS.ADMIN_STATS);
      if (res.status === 'success') {
        setStats(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch admin stats', e);
    } finally {
      setStatsLoading(false);
    }
  }, []);

  // Fetch lecturers for unit creation dropdown
  const fetchLecturers = useCallback(async () => {
    try {
      const res = await apiClient.get(`${API_ENDPOINTS.LIST_USERS}?role=lecturer&limit=100`);
      if (res.status === 'success') {
        setLecturers(res.data?.users || []);
      }
    } catch (e) {
      console.error('Failed to fetch lecturers', e);
    }
  }, []);

  useEffect(() => {
    fetchStats();
    fetchLecturers();
  }, [fetchStats, fetchLecturers]);

  // Fetch users when tab is active or filter/page changes
  useEffect(() => {
    if (activeTab === 'users') {
      fetchUsers();
    }
  }, [activeTab, userFilter, usersPage]);

  const fetchUsers = async () => {
    setUsersLoading(true);
    try {
      let url = `${API_ENDPOINTS.LIST_USERS}?page=${usersPage}&limit=20`;
      if (userFilter) url += `&role=${userFilter}`;
      const res = await apiClient.get(url);
      if (res.status === 'success') {
        setUsers(res.data?.users || []);
        setUsersMeta({
          total: res.data?.total || 0,
          totalPages: res.data?.totalPages || 1,
        });
      }
    } catch (e) {
      console.error('Failed to fetch users', e);
    } finally {
      setUsersLoading(false);
    }
  };

  // ── Create Lecturer Handler ──
  const handleCreateLecturer = async (e) => {
    e.preventDefault();
    setLecturerMsg(null);
    setLecturerLoading(true);

    try {
      const res = await apiClient.post(API_ENDPOINTS.CREATE_LECTURER, lecturerForm);
      if (res.status === 'success') {
        setLecturerMsg({
          type: 'success',
          text: res.message || 'Lecturer created! Credentials sent via email.',
          tempPassword: res.data?.tempPasswordForDevOnly,
        });
        setLecturerForm({ name: '', email: '' });
        fetchLecturers();
        fetchStats();
      }
    } catch (err) {
      setLecturerMsg({ type: 'error', text: err.message || 'Failed to create lecturer.' });
    } finally {
      setLecturerLoading(false);
    }
  };

  // ── Create Unit Handler ──
  const handleCreateUnit = async (e) => {
    e.preventDefault();
    setUnitMsg(null);
    setUnitLoading(true);

    try {
      const res = await apiClient.post(API_ENDPOINTS.CREATE_UNIT, unitForm);
      if (res.status === 'success') {
        setUnitMsg({ type: 'success', text: res.message || `Unit "${unitForm.code}" created!` });
        setUnitForm({ code: '', name: '', description: '', lecturerId: '', courseCode: '', semester: '' });
        fetchStats();
      }
    } catch (err) {
      setUnitMsg({ type: 'error', text: err.message || 'Failed to create unit.' });
    } finally {
      setUnitLoading(false);
    }
  };

  // ── Access guard ──
  if (user?.role !== 'admin') {
    return (
      <div style={{ textAlign: 'center', marginTop: '4rem' }}>
        <h2 style={{ color: 'var(--accent-red)' }}>ACCESS DENIED</h2>
        <p style={{ color: 'var(--text-muted)', marginTop: '1rem' }}>
          Administrator privileges required.
        </p>
        <Link to="/" className="btn" style={{ width: 'auto', display: 'inline-block', marginTop: '2rem', padding: '0.75rem 2rem' }}>
          RETURN TO DASHBOARD
        </Link>
      </div>
    );
  }

  const counts = stats?.counts || {};
  const tabs = [
    { key: 'overview', icon: <BarChart3 size={16} />, label: 'OVERVIEW' },
    { key: 'lecturers', icon: <UserPlus size={16} />, label: 'CREATE LECTURER' },
    { key: 'units', icon: <BookOpen size={16} />, label: 'CREATE UNIT' },
    { key: 'users', icon: <Users size={16} />, label: 'ALL USERS' },
  ];

  return (
    <div>
      {/* Header */}
      <div className="dashboard-header">
        <div>
          <Link to="/" className="back-link">
            <ArrowLeft size={16} />
            RETURN TO DASHBOARD
          </Link>
          <h1 style={{ fontSize: '2.5rem', marginBottom: '0.5rem', marginTop: '1rem' }}>
            <Shield size={28} style={{ marginRight: '0.5rem', verticalAlign: 'middle' }} />
            ADMIN PANEL
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>
            Platform management Interface — {user.email}
          </p>
        </div>
      </div>

      {/* ═══ Stats Cards ═══ */}
      {statsLoading ? (
        <div className="loading-state" style={{ marginBottom: '2rem' }}>Aggregating platform data...</div>
      ) : stats && (
        <div className="admin-stats-grid">
          <div className="stat-card stat-card--green">
            <div className="stat-card-icon"><Users size={18} /></div>
            <div className="stat-card-value">{counts.totalUsers || 0}</div>
            <div className="stat-card-label">Total Users</div>
          </div>
          <div className="stat-card stat-card--blue">
            <div className="stat-card-icon"><GraduationCap size={18} /></div>
            <div className="stat-card-value">{counts.totalStudents || 0}</div>
            <div className="stat-card-label">Students</div>
          </div>
          <div className="stat-card stat-card--yellow">
            <div className="stat-card-icon"><User size={18} /></div>
            <div className="stat-card-value">{counts.totalLecturers || 0}</div>
            <div className="stat-card-label">Lecturers</div>
          </div>
          <div className="stat-card stat-card--cyan">
            <div className="stat-card-icon"><BookOpen size={18} /></div>
            <div className="stat-card-value">{counts.totalUnits || 0}</div>
            <div className="stat-card-label">Active Units</div>
          </div>
          <div className="stat-card stat-card--purple">
            <div className="stat-card-icon"><MessageSquare size={18} /></div>
            <div className="stat-card-value">{counts.totalQuestions || 0}</div>
            <div className="stat-card-label">Questions</div>
          </div>
          <div className="stat-card stat-card--red">
            <div className="stat-card-icon"><Award size={18} /></div>
            <div className="stat-card-value">{counts.totalAnswers || 0}</div>
            <div className="stat-card-label">Answers</div>
          </div>
        </div>
      )}

      {/* Tab Navigation */}
      <div className="admin-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`admin-tab ${activeTab === tab.key ? 'admin-tab--active' : ''}`}
          >
            {tab.icon} {tab.label}
          </button>
        ))}
      </div>

      {/* ═══ Tab: Overview ═══ */}
      {activeTab === 'overview' && (
        <div className="admin-section">
          <h2 className="admin-section-title">
            <BarChart3 size={18} /> PLATFORM ACTIVITY
          </h2>

          <div className="admin-activity-grid">
            {/* Recent Users Panel */}
            <div className="activity-panel">
              <div className="activity-panel-header">
                <span className="activity-panel-title">Recent Registrations</span>
                <span className="activity-panel-count">LATEST 5</span>
              </div>
              {stats?.recentUsers?.length > 0 ? (
                <ul className="activity-list">
                  {stats.recentUsers.map((u) => (
                    <li key={u.id} className="activity-item">
                      <div className="activity-item-icon">
                        <User size={14} />
                      </div>
                      <div className="activity-item-content">
                        <div className="activity-item-name">{u.name}</div>
                        <div className="activity-item-detail">
                          {u.email} · <span className={`role-badge ${u.role}`} style={{ fontSize: '0.6rem', padding: '0.1rem 0.3rem', verticalAlign: 'middle' }}>{u.role}</span>
                        </div>
                      </div>
                      <span className="activity-item-time">{timeAgo(u.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-state" style={{ margin: '1rem', padding: '1.5rem' }}>No users yet.</div>
              )}
            </div>

            {/* Recent Questions Panel */}
            <div className="activity-panel">
              <div className="activity-panel-header">
                <span className="activity-panel-title">Recent Questions</span>
                <span className="activity-panel-count">LATEST 5</span>
              </div>
              {stats?.recentQuestions?.length > 0 ? (
                <ul className="activity-list">
                  {stats.recentQuestions.map((q) => (
                    <li key={q.id} className="activity-item">
                      <div className="activity-item-icon">
                        <MessageSquare size={14} />
                      </div>
                      <div className="activity-item-content">
                        <div className="activity-item-name">{q.title?.length > 50 ? q.title.substring(0, 50) + '...' : q.title}</div>
                        <div className="activity-item-detail">
                          by {q.author} · <span style={{ color: 'var(--accent-green)' }}>{q.unit}</span> {q.unitName}
                        </div>
                      </div>
                      <span className="activity-item-time">{timeAgo(q.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-state" style={{ margin: '1rem', padding: '1.5rem' }}>No questions posted yet.</div>
              )}
            </div>
          </div>

          {/* Quick Actions */}
          <div style={{ display: 'flex', gap: '1rem', marginTop: '2rem' }}>
            <button
              className="btn btn-secondary"
              onClick={() => setActiveTab('lecturers')}
              style={{ width: 'auto', padding: '0.7rem 1.5rem', fontSize: '0.8rem' }}
            >
              <UserPlus size={14} /> ONBOARD LECTURER
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setActiveTab('units')}
              style={{ width: 'auto', padding: '0.7rem 1.5rem', fontSize: '0.8rem' }}
            >
              <BookOpen size={14} /> CREATE UNIT
            </button>
            <button
              className="btn btn-secondary"
              onClick={() => setActiveTab('users')}
              style={{ width: 'auto', padding: '0.7rem 1.5rem', fontSize: '0.8rem' }}
            >
              <Users size={14} /> VIEW ALL USERS
            </button>
          </div>
        </div>
      )}

      {/* ═══ Tab: Create Lecturer ═══ */}
      {activeTab === 'lecturers' && (
        <div className="admin-section" style={{ maxWidth: '600px' }}>
          <h2 className="admin-section-title">
            <UserPlus size={18} /> ONBOARD LECTURER
          </h2>
          <p className="admin-section-desc">
            Create a new lecturer account. A temporary password will be generated and sent to their
            email. The lecturer must reset their password on first login.
          </p>

          {lecturerMsg && (
            <div className={`admin-msg admin-msg--${lecturerMsg.type}`}>
              <span>{lecturerMsg.type === 'success' ? '✓' : '✗'}</span>
              <div>
                {lecturerMsg.text}
                {lecturerMsg.tempPassword && (
                  <div style={{ marginTop: '0.5rem', color: 'var(--accent-yellow)', fontSize: '0.8rem' }}>
                    [DEV MODE] Temp password: <strong>{lecturerMsg.tempPassword}</strong>
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleCreateLecturer}>
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                value={lecturerForm.name}
                onChange={(e) => setLecturerForm({ ...lecturerForm, name: e.target.value })}
                required
                placeholder="e.g. Dr. Jane Wanjiku"
              />
            </div>
            <div className="form-group">
              <label>Email Address</label>
              <input
                type="email"
                value={lecturerForm.email}
                onChange={(e) => setLecturerForm({ ...lecturerForm, email: e.target.value })}
                required
                placeholder="e.g. j.wanjiku@cuk.ac.ke"
              />
            </div>
            <button type="submit" className="btn" disabled={lecturerLoading}>
              <span>{lecturerLoading ? 'CREATING...' : 'CREATE LECTURER ACCOUNT'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ═══ Tab: Create Unit ═══ */}
      {activeTab === 'units' && (
        <div className="admin-section" style={{ maxWidth: '600px' }}>
          <h2 className="admin-section-title">
            <BookOpen size={18} /> CREATE UNIT
          </h2>
          <p className="admin-section-desc">
            Create a new course unit and assign a lecturer. The lecturer will be auto-enrolled.
            Students matching the course code can enroll.
          </p>

          {unitMsg && (
            <div className={`admin-msg admin-msg--${unitMsg.type}`}>
              <span>{unitMsg.type === 'success' ? '✓' : '✗'}</span>
              <span>{unitMsg.text}</span>
            </div>
          )}

          <form onSubmit={handleCreateUnit}>
            <div className="form-group">
              <label>Unit Code</label>
              <input
                type="text"
                value={unitForm.code}
                onChange={(e) => setUnitForm({ ...unitForm, code: e.target.value.toUpperCase() })}
                required
                placeholder="e.g. COMP 401"
              />
              <span className="char-hint">
                Format: 2-5 letters + 3-4 digits (e.g., COMP401, ICS 2201)
              </span>
            </div>
            <div className="form-group">
              <label>Unit Name</label>
              <input
                type="text"
                value={unitForm.name}
                onChange={(e) => setUnitForm({ ...unitForm, name: e.target.value })}
                required
                placeholder="e.g. Software Engineering"
              />
            </div>
            <div className="form-group">
              <label>Course Code (determines which students can enroll)</label>
              <input
                type="text"
                value={unitForm.courseCode}
                onChange={(e) => setUnitForm({ ...unitForm, courseCode: e.target.value.toUpperCase() })}
                required
                placeholder="e.g. BCSC"
              />
              <span className="char-hint">
                Matches the prefix of student registration numbers (e.g., BCSC from BCSC01/0049/2021)
              </span>
            </div>
            <div className="form-group">
              <label>Assigned Lecturer</label>
              <select
                value={unitForm.lecturerId}
                onChange={(e) => setUnitForm({ ...unitForm, lecturerId: e.target.value })}
                required
              >
                <option value="">Select a lecturer...</option>
                {lecturers.map((lec) => (
                  <option key={lec._id} value={lec._id}>
                    {lec.name} ({lec.email})
                  </option>
                ))}
              </select>
              {lecturers.length === 0 && (
                <span style={{ color: 'var(--accent-yellow)', fontSize: '0.75rem', display: 'block', marginTop: '0.25rem' }}>
                  ⚠ No lecturers found. Create a lecturer account first.
                </span>
              )}
            </div>
            <div className="form-group">
              <label>Description (optional)</label>
              <textarea
                value={unitForm.description}
                onChange={(e) => setUnitForm({ ...unitForm, description: e.target.value })}
                placeholder="Brief description of the unit..."
                className="wiki-textarea"
                rows={3}
              />
            </div>
            <div className="form-group">
              <label>Semester (optional)</label>
              <input
                type="text"
                value={unitForm.semester}
                onChange={(e) => setUnitForm({ ...unitForm, semester: e.target.value })}
                placeholder="e.g. 2025/2026 Sem 2"
              />
            </div>
            <button type="submit" className="btn" disabled={unitLoading}>
              <span>{unitLoading ? 'CREATING...' : 'CREATE UNIT'}</span>
            </button>
          </form>
        </div>
      )}

      {/* ═══ Tab: All Users ═══ */}
      {activeTab === 'users' && (
        <div className="admin-section">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <h2 className="admin-section-title" style={{ marginBottom: 0 }}>
              <Users size={18} /> ALL USERS ({usersMeta.total})
            </h2>
            <div className="admin-filters">
              {['', 'student', 'lecturer', 'admin'].map((role) => (
                <button
                  key={role}
                  onClick={() => { setUserFilter(role); setUsersPage(1); }}
                  className={`admin-filter-btn ${userFilter === role ? 'admin-filter-btn--active' : ''}`}
                >
                  {role || 'ALL'}
                </button>
              ))}
            </div>
          </div>

          {usersLoading ? (
            <div className="loading-state">Loading operatives...</div>
          ) : users.length === 0 ? (
            <div className="empty-state">No users found.</div>
          ) : (
            <>
              <div className="admin-table-header">
                <span>NAME</span>
                <span>EMAIL</span>
                <span>ROLE</span>
                <span>STATUS</span>
                <span>REGISTERED</span>
              </div>
              {users.map((u) => (
                <div key={u._id} className="admin-table-row">
                  <span>{u.name}</span>
                  <span style={{ color: 'var(--text-muted)' }}>{u.email}</span>
                  <span>
                    <span className={`role-badge ${u.role}`} style={{ fontSize: '0.65rem' }}>
                      {u.role}
                    </span>
                  </span>
                  <span style={{ color: u.status === 'active' ? 'var(--accent-green)' : 'var(--accent-yellow)' }}>
                    {u.status}
                  </span>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                    {new Date(u.createdAt).toLocaleDateString()}
                  </span>
                </div>
              ))}

              {/* Pagination */}
              {usersMeta.totalPages > 1 && (
                <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', marginTop: '1.5rem' }}>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setUsersPage((p) => Math.max(1, p - 1))}
                    disabled={usersPage === 1}
                    style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
                  >
                    <span>PREV</span>
                  </button>
                  <span style={{ color: 'var(--text-muted)', alignSelf: 'center', fontSize: '0.85rem' }}>
                    Page {usersPage} of {usersMeta.totalPages}
                  </span>
                  <button
                    className="btn btn-secondary"
                    onClick={() => setUsersPage((p) => Math.min(usersMeta.totalPages, p + 1))}
                    disabled={usersPage === usersMeta.totalPages}
                    style={{ width: 'auto', padding: '0.5rem 1.5rem' }}
                  >
                    <span>NEXT</span>
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
