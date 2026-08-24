import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';

function StaffLogin({ onLoginSuccess }) {
  const navigate = useNavigate();
  // Standard Login State
  const [credentials, setCredentials] = useState({ username: '', password: '' });
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Forgot Password State
  const [isForgotPasswordMode, setIsForgotPasswordMode] = useState(false);
  const [forgotPasswordStep, setForgotPasswordStep] = useState(1); // 1: Email, 2: OTP, 3: New Password
  const [fpEmail, setFpEmail] = useState('');
  const [fpOtp, setFpOtp] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpTimer, setFpTimer] = useState(0);
  const [fpErrorMsg, setFpErrorMsg] = useState('');
  const [fpSuccessMsg, setFpSuccessMsg] = useState('');
  const [otpFailed, setOtpFailed] = useState(false);

  // Handle Timer for OTP Resend
  useEffect(() => {
    let interval = null;
    if (fpTimer > 0 && forgotPasswordStep === 2) {
      interval = setInterval(() => {
        setFpTimer((prev) => prev - 1);
      }, 1000);
    } else if (interval) {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [fpTimer, forgotPasswordStep]);

  const handleChange = (e) => {
    setCredentials({ ...credentials, [e.target.name]: e.target.value });
  };

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/staff-login/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials)
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('access_token', data.access);
        localStorage.setItem('refresh_token', data.refresh);
        localStorage.setItem('currentUser', JSON.stringify(data.user));

        if (onLoginSuccess) onLoginSuccess(data.user);
        
        if (data.user.role === 'Manager') navigate('/manager-dashboard');
        else if (data.user.role === 'Assessor') navigate('/register');
        else if (data.user.role === 'Mentor') navigate('/view-logs');
        else navigate('/view-basic-students');
      } else {
        setErrorMsg(data.error || 'Invalid credentials.');
      }
    } catch (error) {
      setErrorMsg('Network error. Ensure the Django server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestOTP = async (e) => {
    if (e) e.preventDefault();
    setFpErrorMsg('');
    setFpSuccessMsg('');
    setOtpFailed(false);
    setFpOtp('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/request-password-reset/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail })
      });
      const data = await response.json();

      if (response.ok) {
        setFpSuccessMsg(data.message);
        setForgotPasswordStep(2);
        setFpTimer(60);
      } else {
        setFpErrorMsg(data.error || 'Failed to send OTP.');
      }
    } catch (error) {
      setFpErrorMsg('Network error while requesting OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setFpErrorMsg('');
    setFpSuccessMsg('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/verify-otp-only/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail, otp: fpOtp })
      });
      const data = await response.json();

      if (response.ok) {
        setFpSuccessMsg('OTP Verified! Please enter your new password.');
        setForgotPasswordStep(3);
      } else {
        setFpErrorMsg(data.error || 'Invalid OTP. You must request a new one.');
        setOtpFailed(true);
      }
    } catch (error) {
      setFpErrorMsg('Network error while verifying OTP.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReset = async (e) => {
    e.preventDefault();
    setFpErrorMsg('');
    setFpSuccessMsg('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:8000/api'}/verify-password-reset/`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: fpEmail, otp: fpOtp, new_password: fpNewPassword })
      });
      const data = await response.json();

      if (response.ok) {
        setFpSuccessMsg(data.message);
        setTimeout(() => {
          setIsForgotPasswordMode(false);
          setForgotPasswordStep(1);
          setFpEmail('');
          setFpOtp('');
          setFpNewPassword('');
          setFpSuccessMsg('');
        }, 3000);
      } else {
        setFpErrorMsg(data.error || 'Failed to reset password. OTP may have expired.');
      }
    } catch (error) {
      setFpErrorMsg('Network error while resetting password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container" style={{ minHeight: '100vh', backgroundColor: '#f8fafc', display: 'flex', justifyContent: 'center', alignItems: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: 'white', borderRadius: '24px', padding: '40px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.05), 0 8px 10px -6px rgba(0,0,0,0.01)', border: '1px solid #e2e8f0', textAlign: 'center' }}>
        
        <img src={logo} alt="Hide & Seek Logo" style={{ height: '75px', objectFit: 'contain', marginBottom: '15px' }} />
        
        {!isForgotPasswordMode ? (
          <>
            <h1 style={{ margin: '0 0 6px 0', fontSize: '24px', color: '#0f172a', fontWeight: '800' }}>Staff Portal Login</h1>
            <p style={{ margin: '0 0 20px 0', color: '#64748b', fontSize: '13px' }}>Welcome back! Sign in to access your dashboard.</p>

            <div style={{ marginBottom: '25px', padding: '12px', backgroundColor: '#fef3c7', border: '1px dashed #f59e0b', borderRadius: '8px', textAlign: 'left' }}>
              <p style={{ margin: '0 0 8px 0', fontSize: '13px', fontWeight: '700', color: '#b45309' }}>🛠️ Test Credentials (Password: 123456)</p>
              <ul style={{ margin: '0', paddingLeft: '20px', fontSize: '12px', color: '#92400e', lineHeight: '1.6' }}>
                <li><strong>Director:</strong> username = director</li>
                <li><strong>Manager:</strong> username = manager</li>
                <li><strong>Assessor:</strong> username = assessor</li>
                <li><strong>Mentor:</strong> username = mentor</li>
              </ul>
            </div>

            <form onSubmit={handleLoginSubmit} style={{ textAlign: 'left' }}>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Username or Email</label>
                <input 
                  type="text" 
                  name="username" 
                  value={credentials.username} 
                  onChange={handleChange} 
                  required 
                  placeholder="e.g. manager or staff@hidenseek.com" 
                  style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} 
                />
              </div>

              <div style={{ marginBottom: '10px' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Password</label>
                <input 
                  type="password" 
                  name="password" 
                  value={credentials.password} 
                  onChange={handleChange} 
                  required 
                  placeholder="Enter password..." 
                  style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} 
                />
              </div>

              <div style={{ textAlign: 'right', marginBottom: '20px' }}>
                <button type="button" onClick={() => { setIsForgotPasswordMode(true); setErrorMsg(''); }} style={{ background: 'none', border: 'none', color: '#0ba355', fontSize: '12px', fontWeight: '700', cursor: 'pointer' }}>
                  Forgot Password?
                </button>
              </div>

              <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', backgroundColor: '#0ba355', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(11, 163, 85, 0.3)' }}>
                {loading ? 'Authenticating...' : 'Sign In to Portal'}
              </button>
            </form>

            {errorMsg && (
              <div style={{ marginTop: '20px', padding: '12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', backgroundColor: '#fee2e2', color: '#991b1b', textAlign: 'center' }}>
                {errorMsg}
              </div>
            )}

            <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #f1f5f9' }}>
              <span style={{ fontSize: '13px', color: '#64748b' }}>New staff member? </span>
              <button type="button" onClick={() => navigate('/staff-register')} style={{ background: 'none', border: 'none', color: '#2563eb', fontWeight: '700', cursor: 'pointer', fontSize: '13px' }}>
                Register New Account
              </button>
            </div>
          </>
        ) : (
          <>
            <h1 style={{ margin: '0 0 6px 0', fontSize: '24px', color: '#0f172a', fontWeight: '800' }}>Reset Password</h1>
            <p style={{ margin: '0 0 30px 0', color: '#64748b', fontSize: '13px' }}>
              {forgotPasswordStep === 1 && 'Enter your registered email to receive an OTP.'}
              {forgotPasswordStep === 2 && 'Enter the OTP sent to your email.'}
              {forgotPasswordStep === 3 && 'Enter your new password.'}
            </p>

            {forgotPasswordStep === 1 && (
              <form onSubmit={handleRequestOTP} style={{ textAlign: 'left' }}>
                <div style={{ marginBottom: '25px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>Registered Email Address</label>
                  <input 
                    type="email" 
                    value={fpEmail} 
                    onChange={(e) => setFpEmail(e.target.value)} 
                    required 
                    placeholder="e.g. staff@hidenseek.com" 
                    style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} 
                  />
                </div>
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '14px', backgroundColor: '#0ba355', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(11, 163, 85, 0.3)' }}>
                  {loading ? 'Sending...' : 'Send OTP via Email'}
                </button>
              </form>
            )}

            {forgotPasswordStep === 2 && (
              <form onSubmit={handleVerifyOTP} style={{ textAlign: 'left' }}>
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>6-Digit OTP</label>
                  <input 
                    type="text" 
                    maxLength="6"
                    value={fpOtp} 
                    onChange={(e) => setFpOtp(e.target.value.replace(/[^0-9]/g, ''))} 
                    required 
                    disabled={otpFailed || fpTimer === 0}
                    placeholder="Enter OTP..." 
                    style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', outline: 'none', letterSpacing: '4px', textAlign: 'center', fontWeight: '700', backgroundColor: (otpFailed || fpTimer === 0) ? '#f1f5f9' : 'white' }} 
                  />
                </div>
                
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {fpTimer > 0 && !otpFailed ? `Resend OTP in ${fpTimer}s` : 'Did not receive OTP?'}
                  </span>
                  <button 
                    type="button" 
                    disabled={(fpTimer > 0 && !otpFailed) || loading} 
                    onClick={handleRequestOTP}
                    style={{ background: 'none', border: 'none', color: (fpTimer > 0 && !otpFailed) ? '#cbd5e1' : '#2563eb', fontSize: '12px', fontWeight: '700', cursor: (fpTimer > 0 && !otpFailed) ? 'not-allowed' : 'pointer' }}
                  >
                    Resend OTP
                  </button>
                </div>

                <button type="submit" disabled={loading || fpOtp.length !== 6 || otpFailed || fpTimer === 0} style={{ width: '100%', padding: '14px', backgroundColor: (otpFailed || fpTimer === 0) ? '#94a3b8' : '#0ba355', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '700', cursor: (otpFailed || fpTimer === 0) ? 'not-allowed' : 'pointer', transition: 'all 0.2s', boxShadow: (otpFailed || fpTimer === 0) ? 'none' : '0 4px 12px rgba(11, 163, 85, 0.3)' }}>
                  {loading ? 'Verifying...' : 'Verify OTP'}
                </button>
              </form>
            )}

            {forgotPasswordStep === 3 && (
              <form onSubmit={handleVerifyReset} style={{ textAlign: 'left' }}>
                <div style={{ marginBottom: '25px' }}>
                  <label style={{ display: 'block', marginBottom: '6px', fontSize: '13px', fontWeight: '600', color: '#475569' }}>New Password</label>
                  <input 
                    type="password" 
                    value={fpNewPassword} 
                    onChange={(e) => setFpNewPassword(e.target.value)} 
                    required 
                    placeholder="Enter new password..." 
                    style={{ width: '100%', padding: '12px 15px', borderRadius: '10px', border: '1px solid #cbd5e1', fontSize: '14px', boxSizing: 'border-box', outline: 'none' }} 
                  />
                </div>

                <button type="submit" disabled={loading || !fpNewPassword} style={{ width: '100%', padding: '14px', backgroundColor: '#0ba355', color: 'white', border: 'none', borderRadius: '12px', fontSize: '15px', fontWeight: '700', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 4px 12px rgba(11, 163, 85, 0.3)' }}>
                  {loading ? 'Resetting...' : 'Reset Password'}
                </button>
              </form>
            )}

            {fpErrorMsg && (
              <div style={{ marginTop: '20px', padding: '12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', backgroundColor: '#fee2e2', color: '#991b1b', textAlign: 'center' }}>
                {fpErrorMsg}
              </div>
            )}
            
            {fpSuccessMsg && (
              <div style={{ marginTop: '20px', padding: '12px', borderRadius: '10px', fontSize: '13px', fontWeight: '600', backgroundColor: '#dcfce7', color: '#166534', textAlign: 'center' }}>
                {fpSuccessMsg}
              </div>
            )}

            <div style={{ marginTop: '30px', paddingTop: '20px', borderTop: '1px solid #f1f5f9' }}>
              <button type="button" onClick={() => { setIsForgotPasswordMode(false); setForgotPasswordStep(1); setFpErrorMsg(''); setFpSuccessMsg(''); }} style={{ background: 'none', border: 'none', color: '#64748b', fontWeight: '600', cursor: 'pointer', fontSize: '13px', display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%', gap: '6px' }}>
                <svg width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
                Back to Login
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

export default StaffLogin;

