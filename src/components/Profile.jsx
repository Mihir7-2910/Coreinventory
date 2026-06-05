import React, { useState } from 'react';
import { User, Mail, Shield, Lock, Eye, EyeOff, CheckCircle2, LogOut } from 'lucide-react';
import { getDB, saveDB } from '../utils/storage';

export default function Profile({ currentUser, onUpdateUser, onLogout }) {
  const [name, setName] = useState(currentUser?.name || '');
  const [email] = useState(currentUser?.email || '');
  
  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleUpdateProfile = (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!name.trim()) {
      setErrorMsg('Name cannot be empty.');
      return;
    }

    const db = getDB();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());
    
    if (userIndex !== -1) {
      db.users[userIndex].name = name;
      db.currentUser = db.users[userIndex];
      saveDB(db);
      onUpdateUser(db.currentUser);
      setSuccessMsg('Profile details updated successfully!');
    } else {
      setErrorMsg('User account not found.');
    }
  };

  const handleChangePassword = (e) => {
    e.preventDefault();
    setSuccessMsg('');
    setErrorMsg('');

    if (!currentPassword || !newPassword || !confirmPassword) {
      setErrorMsg('Please fill in all password fields.');
      return;
    }

    if (newPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('New password and confirmation do not match.');
      return;
    }

    const db = getDB();
    const userIndex = db.users.findIndex(u => u.email.toLowerCase() === email.toLowerCase());

    if (userIndex !== -1) {
      const user = db.users[userIndex];
      if (user.password !== currentPassword) {
        setErrorMsg('The current password you entered is incorrect.');
        return;
      }

      db.users[userIndex].password = newPassword;
      db.currentUser = db.users[userIndex];
      saveDB(db);
      onUpdateUser(db.currentUser);
      setSuccessMsg('Password changed successfully!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } else {
      setErrorMsg('User account not found.');
    }
  };

  return (
    <div style={{ maxWidth: '640px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Alert Notices */}
      {successMsg && (
        <div style={{ color: 'var(--success)', background: 'var(--success-glow)', border: '1px solid var(--success)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <CheckCircle2 size={16} />
          {successMsg}
        </div>
      )}

      {errorMsg && (
        <div style={{ color: 'var(--danger)', background: 'var(--danger-glow)', border: '1px solid var(--danger)', padding: '12px', borderRadius: 'var(--radius-md)', fontSize: '13px' }}>
          {errorMsg}
        </div>
      )}

      {/* Main Profile Info Form */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, borderBottom: '1px solid var(--card-border)', paddingBottom: '12px', marginBottom: '20px' }}>
          My Account Details
        </h3>

        <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label>Email Address (Immutable)</label>
              <div className="input-container">
                <Mail size={16} />
                <input
                  type="email"
                  className="form-input"
                  value={email}
                  disabled
                  style={{ opacity: 0.7, background: 'rgba(255,255,255,0.01)' }}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Security Role Privilege</label>
              <div className="input-container">
                <Shield size={16} />
                <input
                  type="text"
                  className="form-input"
                  value={currentUser?.role || 'Staff'}
                  disabled
                  style={{ opacity: 0.7, background: 'rgba(255,255,255,0.01)' }}
                />
              </div>
            </div>
          </div>

          <div className="form-group">
            <label>Full Display Name</label>
            <div className="input-container">
              <User size={16} />
              <input
                type="text"
                className="form-input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
            <button 
              type="button" 
              className="btn btn-secondary btn-danger" 
              onClick={onLogout}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <LogOut size={16} />
              Sign Out Session
            </button>

            <button type="submit" className="btn">
              Save Profile Details
            </button>
          </div>
        </form>
      </div>

      {/* Change Password Form */}
      <div style={{ background: 'var(--card-bg)', border: '1px solid var(--card-border)', borderRadius: 'var(--radius-lg)', padding: '24px' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 600, borderBottom: '1px solid var(--card-border)', paddingBottom: '12px', marginBottom: '20px' }}>
          Change Password
        </h3>

        <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div className="form-group">
            <label>Current Password</label>
            <div className="input-container">
              <Lock size={16} />
              <input
                type={showPass ? "text" : "password"}
                className="form-input"
                placeholder="Enter current password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div className="form-group">
              <label>New Password</label>
              <div className="input-container">
                <Lock size={16} />
                <input
                  type={showPass ? "text" : "password"}
                  className="form-input"
                  placeholder="At least 6 chars"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label>Confirm New Password</label>
              <div className="input-container">
                <Lock size={16} />
                <input
                  type={showPass ? "text" : "password"}
                  className="form-input"
                  placeholder="Confirm new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '10px' }}>
            <button 
              type="button" 
              className="btn btn-ghost btn-sm"
              onClick={() => setShowPass(!showPass)}
              style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPass ? 'Hide Characters' : 'Reveal Characters'}
            </button>

            <button type="submit" className="btn">
              Update Password
            </button>
          </div>
        </form>
      </div>

    </div>
  );
}
