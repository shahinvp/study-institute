import { useState, useEffect } from 'react';
import { Routes, Route, NavLink, Navigate, useNavigate, useLocation } from 'react-router-dom';
import SplashScreen from './pages/SplashScreen';
import AssessmentForm from './pages/assessment_form';
import ViewStudents from './pages/ViewStudents';
import ClassLogForm from './pages/ClassLogForm';
import ViewClassLogs from './pages/ViewClassLogs';
import BasicStudentForm from './pages/BasicStudentForm';
import ViewBasicStudents from './pages/ViewBasicStudents';
import StudentPayments from './pages/StudentPayments';
import PaymentForm from './pages/PaymentForm';
import StaffLogin from './pages/StaffLogin';
import StaffRegister from './pages/StaffRegister';
import ManagerDashboard from './pages/ManagerDashboard';
import StaffDetails from './pages/StaffDetails';
import logo from './assets/green_logo.png';
import './App.css';

function App() {
  const [showSplash, setShowSplash] = useState(() => {
    return !sessionStorage.getItem('splashShown');
  });

  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUser');
    return saved ? JSON.parse(saved) : null;
  });
  const [pendingCount, setPendingCount] = useState(0);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (currentUser?.role === 'Manager') {
      const fetchPendingCount = () => {
        fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-users/`)
          .then(res => res.json())
          .then(data => {
            if (Array.isArray(data)) {
              setPendingCount(data.filter(u => u.status === 'Pending').length);
            }
          })
          .catch(err => console.error(err));
      };

      fetchPendingCount();
      const interval = setInterval(fetchPendingCount, 5000);
      return () => clearInterval(interval);
    }
  }, [currentUser]);

  const handleSplashComplete = () => {
    sessionStorage.setItem('splashShown', 'true');
    setShowSplash(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('currentUser');
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setCurrentUser(null);
    navigate('/staff-login');
  };

  if (showSplash) {
    return <SplashScreen onComplete={handleSplashComplete} />;
  }

  // Public unauthenticated routes
  if (location.pathname === '/staff-login') {
    return <StaffLogin onLoginSuccess={(user) => setCurrentUser(user)} />;
  }

  if (location.pathname === '/staff-register') {
    return <StaffRegister />;
  }

  if (!currentUser) {
    return <Navigate to="/staff-login" replace />;
  }

  const role = currentUser?.role;

  return (
    <div className="app-container dashboard-layout">
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="sidebar-overlay" 
          onClick={() => setIsSidebarOpen(false)}
        ></div>
      )}

      {/* Sidebar Navigation */}
      <aside className={`sidebar ${isSidebarOpen ? 'open' : ''}`} style={{ display: 'flex', flexDirection: 'column' }}>
        <div className="sidebar-header" style={{ cursor: 'pointer' }} onClick={() => { navigate('/'); setIsSidebarOpen(false); }}>
          <img src={logo} alt="Hide & Seek Logo" className="sidebar-logo" />
        </div>

        <nav className="sidebar-nav" style={{ flex: 1 }} onClick={() => setIsSidebarOpen(false)}>
          {/* MANAGER DASHBOARD & STAFF DETAILS AT VERY TOP */}
          {role === 'Manager' && (
            <>
              <NavLink
                to="/manager-dashboard"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" /></svg>
                Manager Overview
              </NavLink>

              <NavLink
                to="/staff-details"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
                style={{ marginBottom: '10px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" /></svg>
                  Staff Details
                </div>
                {pendingCount > 0 && (
                  <span style={{ backgroundColor: '#ef4444', color: 'white', fontSize: '10px', fontWeight: '800', padding: '2px 8px', borderRadius: '12px', boxShadow: '0 0 8px rgba(239, 68, 68, 0.4)' }}>
                    {pendingCount}
                  </span>
                )}
              </NavLink>
            </>
          )}

          {/* ASSESSOR ROLE NAVIGATION */}
          {role === 'Assessor' && (
            <NavLink
              to="/register"
              className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
            >
              <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
              Assessment Form
            </NavLink>
          )}

          {/* MENTOR ROLE NAVIGATION */}
          {role === 'Mentor' && (
            <>
              <NavLink
                to="/view-logs"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                Class Logs
              </NavLink>
              <NavLink
                to="/add-log"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
                + Add Class Log
              </NavLink>
            </>
          )}

          {/* HEAD & MANAGER ROLE NAVIGATION */}
          {(role === 'Head' || role === 'Manager') && (
            <>
              <NavLink
                to="/view-basic-students"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>
                Basic student Details
              </NavLink>

              <NavLink
                to="/view-students"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" /></svg>
                Assessment
              </NavLink>

              <NavLink
                to="/view-logs"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                Class Logs
              </NavLink>

              <NavLink
                to="/payments"
                className={({ isActive }) => isActive ? "sidebar-link active" : "sidebar-link"}
              >
                <svg className="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3h12M6 8h12M6 13h7M6 13a5 5 0 0 0 5-5M6 13l9 8" /></svg>
                Payments
              </NavLink>
            </>
          )}
        </nav>

        {/* LOGGED IN USER PROFILE CARD & LOGOUT AT SIDEBAR BOTTOM */}
        {currentUser && (
          <div style={{ marginTop: 'auto', paddingTop: '15px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '12px', marginBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                {currentUser?.profile_photo ? (
                  <img src={currentUser.profile_photo} alt={currentUser.full_name} style={{ width: '36px', height: '36px', borderRadius: '50%', objectFit: 'cover' }} />
                ) : (
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: '#0ba355', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '14px' }}>
                    {currentUser?.full_name?.charAt(0) || 'U'}
                  </div>
                )}
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: '13px', fontWeight: 'bold', color: 'white', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {currentUser?.full_name || 'User'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ padding: '1px 6px', borderRadius: '4px', backgroundColor: role === 'Manager' ? '#ef4444' : role === 'Head' ? '#f59e0b' : role === 'Assessor' ? '#3b82f6' : '#10b981', color: 'white', fontWeight: 'bold', fontSize: '9px' }}>
                      {role}
                    </span>
                    {role !== 'Manager' && currentUser?.place && <span>• {currentUser.place}</span>}
                  </div>
                </div>
              </div>

              <button
                onClick={() => setShowLogoutConfirm(true)}
                style={{
                  width: '100%', padding: '8px', background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)',
                  color: '#fca5a5', borderRadius: '6px', fontSize: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'flex',
                  alignItems: 'center', justifyContent: 'center', gap: '6px', transition: 'all 0.2s'
                }}>
                <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
                Logout
              </button>
            </div>
          </div>
        )}
      </aside>

      {/* Main Content Area */}
      <main className="main-content">
        {/* Mobile Header (Hidden on Desktop) */}
        <div className="mobile-header">
          <button className="mobile-menu-btn" onClick={() => setIsSidebarOpen(true)}>
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path></svg>
          </button>
          <img src={logo} alt="Logo" style={{ height: '36px', objectFit: 'contain' }} />
          <div style={{ width: '24px' }}></div> {/* Spacer for center alignment */}
        </div>

        <Routes>
          <Route path="/staff-login" element={<StaffLogin onLoginSuccess={(user) => setCurrentUser(user)} />} />
          <Route path="/staff-register" element={<StaffRegister />} />

          {/* Default Redirection based on Role */}
          <Route path="/" element={
            role === 'Assessor' ? <Navigate to="/register" replace /> :
              role === 'Mentor' ? <Navigate to="/view-logs" replace /> :
                role === 'Manager' ? <Navigate to="/manager-dashboard" replace /> :
                  <Navigate to="/view-basic-students" replace />
          } />

          {/* Manager Exclusive Routes */}
          {role === 'Manager' && (
            <>
              <Route path="/manager-dashboard" element={<ManagerDashboard />} />
              <Route path="/staff-details" element={<StaffDetails />} />
            </>
          )}

          {/* Role Protected Routes */}
          {(role === 'Assessor' || role === 'Head' || role === 'Manager') && (
            <>
              <Route path="/register" element={<AssessmentForm />} />
              <Route path="/edit/:id" element={<AssessmentForm />} />
            </>
          )}

          {(role === 'Head' || role === 'Manager') && (
            <>
              <Route path="/add-basic-student" element={<BasicStudentForm />} />
              <Route path="/edit-basic-student/:id" element={<BasicStudentForm />} />
              <Route path="/payments" element={<StudentPayments />} />
              <Route path="/add-payment" element={<PaymentForm />} />
              <Route path="/edit-payment/:id" element={<PaymentForm />} />
            </>
          )}

          {role !== 'Assessor' && (
            <>
              <Route path="/view-basic-students" element={<ViewBasicStudents />} />
              <Route path="/view-students" element={<ViewStudents />} />
            </>
          )}
          <Route path="/add-log" element={<ClassLogForm />} />
          <Route path="/edit-log/:id" element={<ClassLogForm />} />
          <Route path="/view-logs" element={<ViewClassLogs />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* Logout Confirmation Modal */}
      {showLogoutConfirm && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)', zIndex: 9999, display: 'flex', 
          alignItems: 'center', justifyContent: 'center', padding: '20px'
        }}>
          <div style={{
            background: 'white', padding: '30px', borderRadius: '24px', width: '100%', maxWidth: '380px',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', textAlign: 'center', animation: 'fadeIn 0.3s ease-out'
          }}>
            <div style={{ width: '64px', height: '64px', background: '#fef2f2', color: '#ef4444', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto' }}>
              <svg width="32" height="32" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path></svg>
            </div>
            <h3 style={{ margin: '0 0 10px 0', fontSize: '20px', fontWeight: '800', color: '#0f172a' }}>Confirm Logout</h3>
            <p style={{ margin: '0 0 25px 0', fontSize: '14px', color: '#64748b' }}>Are you sure you want to securely end your session and log out?</p>
            <div style={{ display: 'flex', gap: '15px' }}>
              <button 
                onClick={() => setShowLogoutConfirm(false)}
                style={{ flex: 1, padding: '12px', background: '#f1f5f9', color: '#475569', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', transition: 'all 0.2s' }}
              >
                Cancel
              </button>
              <button 
                onClick={() => { setShowLogoutConfirm(false); handleLogout(); }}
                style={{ flex: 1, padding: '12px', background: '#ef4444', color: 'white', border: 'none', borderRadius: '12px', fontWeight: '700', fontSize: '14px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 10px rgba(239, 68, 68, 0.3)' }}
              >
                Log Out
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;

