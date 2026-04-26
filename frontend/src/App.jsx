import { Routes, Route, Navigate, Link } from 'react-router-dom'
import { useAuth } from './contexts/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import VerifyOtp from './pages/VerifyOtp'
import ResetPassword from './pages/ResetPassword'
import Dashboard from './pages/Dashboard'
import AdminPanel from './pages/AdminPanel'
import UnitSpace from './pages/UnitSpace'
import QuestionDetail from './pages/QuestionDetail'
import NotificationCenter from './components/NotificationCenter'
import { Shield, LogOut } from 'lucide-react'

function App() {
  const { user, loading, logout } = useAuth()


  const handleLogout = async () => {
    await logout()
    window.location.href = '/login'
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loading-pulse">
          <div className="loading-bar" />
          <span>Loading...</span>
        </div>
      </div>
    )
  }

  // Force password reset for lecturers on first login
  const mustResetPassword = user?.mustResetPassword

  return (
    <div className="app-container">
      <nav className="navbar">
        <Link to="/" className="logo">USHIRIKA<span className="logo-dot">.</span></Link>
        {user && (
          <div className="user-info">
            <NotificationCenter />
            {user.role === 'admin' && (
              <Link
                to="/admin"
                className="admin-link"
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  color: 'var(--accent-yellow)', fontSize: '0.8rem',
                  textDecoration: 'none', fontFamily: 'var(--font-mono)',
                }}
              >
                <Shield size={14} /> ADMIN
              </Link>
            )}
            <span className="pseudonym">{user.pseudonym}</span>
            <span className={`role-badge ${user.role}`}>{user.role}</span>
            <button
              onClick={handleLogout}
              className="logout-btn"
              title="Logout"
              style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                background: 'none', border: '1px solid var(--border)',
                color: 'var(--accent-red)', cursor: 'pointer',
                padding: '0.4rem 0.75rem', fontFamily: 'var(--font-mono)',
                fontSize: '0.75rem', transition: 'all 0.2s ease',
              }}
            >
              <LogOut size={14} /> EXIT
            </button>
          </div>
        )}
      </nav>
      
      <main className="content">
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={!user ? <Login /> : <Navigate to="/" />} />
          <Route path="/register" element={!user ? <Register /> : <Navigate to="/" />} />
          <Route path="/verify-otp" element={!user ? <VerifyOtp /> : <Navigate to="/" />} />

          {/* Protected Routes */}
          <Route
            path="/"
            element={
              user
                ? (mustResetPassword ? <Navigate to="/reset-password" /> : <Dashboard />)
                : <Navigate to="/login" />
            }
          />
          <Route
            path="/reset-password"
            element={user ? <ResetPassword /> : <Navigate to="/login" />}
          />
          <Route
            path="/admin"
            element={user ? <AdminPanel /> : <Navigate to="/login" />}
          />
          <Route
            path="/units/:unitId"
            element={
              user
                ? (mustResetPassword ? <Navigate to="/reset-password" /> : <UnitSpace />)
                : <Navigate to="/login" />
            }
          />
          <Route
            path="/questions/:questionId"
            element={
              user
                ? (mustResetPassword ? <Navigate to="/reset-password" /> : <QuestionDetail />)
                : <Navigate to="/login" />
            }
          />
        </Routes>
      </main>

      <footer className="app-footer">
        <span>USHIRIKA v1.0</span>
        <span className="footer-sep">·</span>
        <span>Co-operative University of Kenya</span>
      </footer>
    </div>
  )
}

export default App
