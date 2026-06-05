import React, { useState, useEffect } from 'react';
import { getDB, saveDB } from './utils/storage';
import Auth from './components/Auth';
import DashboardLayout from './components/DashboardLayout';
import Dashboard from './components/Dashboard';
import Products from './components/Products';
import Operations from './components/Operations';
import MoveHistory from './components/MoveHistory';
import Settings from './components/Settings';
import Profile from './components/Profile';

export default function App() {
  const [db, setDb] = useState(null);
  const [currentUser, setCurrentUser] = useState(null);
  const [activeTab, setActiveTab] = useState('Dashboard');

  // Load database state on initial render
  useEffect(() => {
    const loadedDB = getDB();
    setDb(loadedDB);
    if (loadedDB.currentUser) {
      setCurrentUser(loadedDB.currentUser);
    }
  }, []);

  // Cursor Sparkle Mouse Trail Particle Effect
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (Math.random() > 0.45) return; // Throttle to maintain 60FPS

      const particle = document.createElement('div');
      particle.className = 'sparkle-particle';

      // Pick random glowing color
      const colors = ['#6366f1', '#a855f7', '#06d6a0', '#0ea5e9', '#f59e0b'];
      const color = colors[Math.floor(Math.random() * colors.length)];
      particle.style.background = color;
      particle.style.boxShadow = `0 0 10px ${color}, 0 0 20px ${color}`;

      // Set coordinates
      particle.style.left = `${e.clientX}px`;
      particle.style.top = `${e.clientY}px`;

      // Set translation offsets
      const dx = (Math.random() - 0.5) * 70;
      const dy = (Math.random() - 0.5) * 70;
      particle.style.setProperty('--dx', `${dx}px`);
      particle.style.setProperty('--dy', `${dy}px`);

      // Set random particle dimensions
      const size = Math.floor(Math.random() * 6) + 4;
      particle.style.width = `${size}px`;
      particle.style.height = `${size}px`;

      document.body.appendChild(particle);

      // Clean up DOM element
      setTimeout(() => {
        particle.remove();
      }, 800);
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleLoginSuccess = (user) => {
    setCurrentUser(user);
    // Reload DB state to catch current session changes
    setDb(getDB());
    setActiveTab('Dashboard');
  };

  const handleLogout = () => {
    const confirmLogout = window.confirm('Are you sure you want to sign out?');
    if (!confirmLogout) return;

    const updatedDB = getDB();
    updatedDB.currentUser = null;
    saveDB(updatedDB);
    setDb(updatedDB);
    setCurrentUser(null);
  };

  const handleUpdateDB = (newDb) => {
    setDb(newDb);
  };

  const handleUpdateUser = (updatedUser) => {
    setCurrentUser(updatedUser);
    // Sync DB state
    setDb(getDB());
  };

  // If DB hasn't finished loading yet
  if (!db) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', background: '#0a0e1a', color: '#94a3b8' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px' }}>
          <div style={{ width: '40px', height: '40px', border: '3px solid var(--card-border)', borderTopColor: 'var(--primary)', borderRadius: '50%', animation: 'pulse 1s infinite' }} />
          <span>Spinning up CoreInventory IMS...</span>
        </div>
      </div>
    );
  }

  // Render Login screen if user session is not found
  if (!currentUser) {
    return <Auth onLoginSuccess={handleLoginSuccess} />;
  }

  return (
    <DashboardLayout
      currentUser={currentUser}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onLogout={handleLogout}
      db={db}
    >
      <div key={activeTab} className="page-transition">
        {activeTab === 'Dashboard' && (
          <Dashboard 
            db={db} 
            onUpdateDB={handleUpdateDB} 
            onNavigate={setActiveTab} 
          />
        )}
        {activeTab === 'Products' && (
          <Products 
            db={db} 
            onUpdateDB={handleUpdateDB} 
          />
        )}
        {activeTab === 'Operations' && (
          <Operations 
            db={db} 
            onUpdateDB={handleUpdateDB} 
          />
        )}
        {activeTab === 'Ledger' && (
          <MoveHistory 
            db={db} 
          />
        )}
        {activeTab === 'Settings' && (
          <Settings 
            db={db} 
            onUpdateDB={handleUpdateDB} 
          />
        )}
        {activeTab === 'Profile' && (
          <Profile 
            currentUser={currentUser} 
            onUpdateUser={handleUpdateUser} 
            onLogout={handleLogout} 
          />
        )}
      </div>
    </DashboardLayout>
  );
}
