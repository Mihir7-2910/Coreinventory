import React, { useState } from 'react';
import { Mail, Lock, User, Shield, Key, Eye, EyeOff, ClipboardCheck } from 'lucide-react';
import { getDB, saveDB } from '../utils/storage';

export default function Auth({ onLoginSuccess }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup' | 'forgot' | 'otp' | 'reset'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState('Inventory Manager'); // Default role
  const [showPassword, setShowPassword] = useState(false);
  
  // OTP simulation states
  const [simulatedOTP, setSimulatedOTP] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const handleLogin = (e) => {
    e.preventDefault();
    setError('');
    const db = getDB();
    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    
    if (user) {
      db.currentUser = user;
      saveDB(db);
      onLoginSuccess(user);
    } else {
      setError('Invalid email or password. Try: admin@coreinventory.com / password123');
    }
  };

  const handleSignup = (e) => {
    e.preventDefault();
    setError('');
    if (!name || !email || !password) {
      setError('Please fill in all fields.');
      return;
    }

    const db = getDB();
    const exists = db.users.some(u => u.email.toLowerCase() === email.toLowerCase());
    if (exists) {
      setError('A user with this email already exists.');
      return;
    }

    const newUser = { email, password, name, role };
    db.users.push(newUser);
    db.currentUser = newUser;
    saveDB(db);
    onLoginSuccess(newUser);
  };

  const handleForgotPassword = (e) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    if (!email) {
      setError('Please enter your email address.');
      return;
    }

    const db = getDB();
    const user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (!user) {
      setError('No account found with this email.');
      return;
    }

    // Generate a mock 6-digit OTP code
    const generated = Math.floor(100000 + Math.random() * 900000).toString();
    setSimulatedOTP(generated);
    setMode('otp');
    setInfoMessage(`A verification code has been simulated for ${email}.`);
  };

  const handleVerifyOTP = (e) => {
    e.preventDefault();
    setError('');
    if (otpInput === simulatedOTP) {
      setMode('reset');
    } else {
      setError('Invalid OTP code. Please enter the code shown in the blue banner.');
    }
  };

  const handleResetPassword = (e) => {
    e.preventDefault();
    setError('');
    if (!newPassword || newPassword.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    const db = getDB();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    if (userIndex !== -1) {
      db.users[userIndex].password = newPassword;
      db.currentUser = db.users[userIndex];
      saveDB(db);
      onLoginSuccess(db.currentUser);
    } else {
      setError('An error occurred. Please try again.');
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <ClipboardCheck size={32} />
            <span>CoreInventory</span>
          </div>
          <h2 className="auth-subtitle">
            {mode === 'login' && 'Sign in to manage your inventory'}
            {mode === 'signup' && 'Create your staff account'}
            {mode === 'forgot' && 'Reset your password'}
            {mode === 'otp' && 'Enter verification code'}
            {mode === 'reset' && 'Create a new password'}
          </h2>
        </div>

        {/* OTP Simulation Alert Box */}
        {mode === 'otp' && simulatedOTP && (
          <div className="otp-banner">
            <strong>[Mock System OTP Simulation]</strong>
            <p>Verification code sent via simulated network:</p>
            <div className="otp-code">{simulatedOTP}</div>
            <p style={{ fontSize: '11px', opacity: 0.8 }}>Copy and paste this code below to proceed.</p>
          </div>
        )}

        {error && (
          <div style={{ color: 'var(--danger)', background: 'var(--danger-glow)', border: '1px solid var(--danger)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '13px', marginBottom: '20px' }}>
            {error}
          </div>
        )}

        {infoMessage && mode !== 'otp' && (
          <div style={{ color: 'var(--info)', background: 'var(--info-glow)', border: '1px solid var(--info)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '13px', marginBottom: '20px' }}>
            {infoMessage}
          </div>
        )}

        {mode === 'login' && (
          <form className="auth-form" onSubmit={handleLogin}>
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-container">
                <Mail size={18} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="admin@coreinventory.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-container">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '14px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="auth-actions">
              <span className="auth-link" onClick={() => { setMode('forgot'); setError(''); }}>Forgot password?</span>
              <span className="auth-link" onClick={() => { setMode('signup'); setError(''); }}>Create account</span>
            </div>

            <button type="submit" className="btn">Sign In</button>
          </form>
        )}

        {mode === 'signup' && (
          <form className="auth-form" onSubmit={handleSignup}>
            <div className="form-group">
              <label>Full Name</label>
              <div className="input-container">
                <User size={18} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Alex Mercer"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Email Address</label>
              <div className="input-container">
                <Mail size={18} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="alex@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group">
              <label>Role</label>
              <div className="input-container">
                <Shield size={18} />
                <select
                  className="select-input"
                  style={{ paddingLeft: '42px', height: '45px', background: 'rgba(255, 255, 255, 0.03)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-md)' }}
                  value={role}
                  onChange={(e) => setRole(e.target.value)}
                >
                  <option value="Inventory Manager">Inventory Manager (Admin)</option>
                  <option value="Warehouse Staff">Warehouse Staff (Operator)</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>Password</label>
              <div className="input-container">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '14px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="auth-actions">
              <span>Already have an account?</span>
              <span className="auth-link" onClick={() => { setMode('login'); setError(''); }}>Sign in</span>
            </div>

            <button type="submit" className="btn">Create Account</button>
          </form>
        )}

        {mode === 'forgot' && (
          <form className="auth-form" onSubmit={handleForgotPassword}>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Enter your account's email address and we will generate a simulated verification code to reset your password.
            </p>
            <div className="form-group">
              <label>Email Address</label>
              <div className="input-container">
                <Mail size={18} />
                <input
                  type="email"
                  className="form-input"
                  placeholder="admin@coreinventory.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="auth-actions">
              <span className="auth-link" onClick={() => { setMode('login'); setError(''); }}>Back to login</span>
            </div>

            <button type="submit" className="btn">Send Verification Code</button>
          </form>
        )}

        {mode === 'otp' && (
          <form className="auth-form" onSubmit={handleVerifyOTP}>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Enter the 6-digit code shown above in the blue simulation box.
            </p>
            <div className="form-group">
              <label>Verification Code</label>
              <div className="input-container">
                <Key size={18} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Enter 6-digit OTP"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value)}
                  maxLength={6}
                  required
                />
              </div>
            </div>

            <div className="auth-actions">
              <span className="auth-link" onClick={() => { setMode('forgot'); setError(''); }}>Resend code</span>
              <span className="auth-link" onClick={() => { setMode('login'); setError(''); }}>Cancel</span>
            </div>

            <button type="submit" className="btn">Verify Code</button>
          </form>
        )}

        {mode === 'reset' && (
          <form className="auth-form" onSubmit={handleResetPassword}>
            <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
              Choose a secure new password for your account.
            </p>
            <div className="form-group">
              <label>New Password</label>
              <div className="input-container">
                <Lock size={18} />
                <input
                  type={showPassword ? "text" : "password"}
                  className="form-input"
                  placeholder="At least 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{ position: 'absolute', right: '14px', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)' }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn">Reset Password & Login</button>
          </form>
        )}
      </div>
    </div>
  );
}
