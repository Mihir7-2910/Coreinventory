import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, Package, RefreshCcw, History, Settings, User, 
  Sun, Moon, Bell, LogOut, ClipboardCheck, AlertTriangle 
} from 'lucide-react';

export default function DashboardLayout({ currentUser, activeTab, onTabChange, onLogout, db, children }) {
  const [theme, setTheme] = useState('dark');
  const [showNotifications, setShowNotifications] = useState(false);

  // Toggle Dark/Light mode
  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
  };

  // Compute low stock items for notifications
  const lowStockAlerts = [];
  db.products.forEach(prod => {
    const totalStock = Object.values(prod.stockLevels || {}).reduce((sum, qty) => sum + qty, 0);
    if (totalStock === 0) {
      lowStockAlerts.push({ id: prod.id, sku: prod.sku, name: prod.name, text: `Out of Stock: SKU ${prod.sku} balance is 0 units.` });
    } else if (totalStock < prod.minStockAlert) {
      lowStockAlerts.push({ id: prod.id, sku: prod.sku, name: prod.name, text: `Low Stock: SKU ${prod.sku} has ${totalStock} units (Min: ${prod.minStockAlert}).` });
    }
  });

  // Automatically hide notifications dropdown when clicking outside
  useEffect(() => {
    const handleOutsideClick = () => setShowNotifications(false);
    if (showNotifications) {
      window.addEventListener('click', handleOutsideClick);
    }
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [showNotifications]);

  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
  };

  return (
    <div className="app-container">
      
      {/* Sidebar Navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <ClipboardCheck size={24} />
            <span>CoreInventory</span>
          </div>
        </div>

        <nav className="sidebar-menu">
          <span className="sidebar-label">Overview</span>
          
          <button 
            className={`sidebar-item ${activeTab === 'Dashboard' ? 'active' : ''}`}
            onClick={() => onTabChange('Dashboard')}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
          >
            <LayoutDashboard size={18} />
            <span>Dashboard</span>
          </button>

          <span className="sidebar-label">Inventory</span>

          <button 
            className={`sidebar-item ${activeTab === 'Products' ? 'active' : ''}`}
            onClick={() => onTabChange('Products')}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
          >
            <Package size={18} />
            <span>Products SKU</span>
          </button>

          <button 
            className={`sidebar-item ${activeTab === 'Operations' ? 'active' : ''}`}
            onClick={() => onTabChange('Operations')}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
          >
            <RefreshCcw size={18} />
            <span>Stock Operations</span>
          </button>

          <button 
            className={`sidebar-item ${activeTab === 'Ledger' ? 'active' : ''}`}
            onClick={() => onTabChange('Ledger')}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
          >
            <History size={18} />
            <span>Stock Ledger</span>
          </button>

          <span className="sidebar-label">Configuration</span>

          <button 
            className={`sidebar-item ${activeTab === 'Settings' ? 'active' : ''}`}
            onClick={() => onTabChange('Settings')}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left' }}
          >
            <Settings size={18} />
            <span>Settings</span>
          </button>
        </nav>

        {/* Profile drawer click to go to My Profile */}
        <div className="sidebar-footer">
          <div 
            className={`profile-card-mini sidebar-item ${activeTab === 'Profile' ? 'active' : ''}`}
            onClick={() => onTabChange('Profile')}
            style={{ padding: '8px', cursor: 'pointer', display: 'flex', width: '100%', border: 'none', background: 'none', textAlign: 'left' }}
          >
            <div className="profile-avatar">
              {getInitials(currentUser?.name)}
            </div>
            <div className="profile-info">
              <div className="profile-name">{currentUser?.name || 'Inventory Manager'}</div>
              <div className="profile-role">{currentUser?.role || 'Manager'}</div>
            </div>
          </div>
          
          <button 
            className="sidebar-item" 
            onClick={onLogout}
            style={{ border: 'none', background: 'none', width: '100%', textAlign: 'left', display: 'flex', alignItems: 'center', gap: '12px', padding: '12px' }}
          >
            <LogOut size={16} />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Wrapper */}
      <div className="main-wrapper">
        <header className="topbar">
          <h2 className="topbar-title">
            {activeTab === 'Dashboard' && 'Inventory Control Center'}
            {activeTab === 'Products' && 'Product SKU Management'}
            {activeTab === 'Operations' && 'Inventory Routing Operations'}
            {activeTab === 'Ledger' && 'Stock Move Ledger (Audit)'}
            {activeTab === 'Settings' && 'System Configuration Settings'}
            {activeTab === 'Profile' && 'User Settings & Security'}
          </h2>

          <div className="topbar-actions">
            
            {/* Dark/Light mode theme toggle */}
            <button className="theme-toggle" onClick={toggleTheme} title="Toggle Theme">
              {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
            </button>

            {/* Notifications Dropdown */}
            <div style={{ position: 'relative' }} onClick={(e) => e.stopPropagation()}>
              <button 
                className="theme-toggle" 
                onClick={() => setShowNotifications(!showNotifications)} 
                title="View Alerts"
                style={{ position: 'relative' }}
              >
                <Bell size={20} />
                {lowStockAlerts.length > 0 && (
                  <span style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    width: '10px',
                    height: '10px',
                    background: 'var(--danger)',
                    borderRadius: '50%',
                    border: '2px solid var(--bg-secondary)'
                  }} />
                )}
              </button>

              {showNotifications && (
                <div style={{
                  position: 'absolute',
                  top: '50px',
                  right: 0,
                  width: '320px',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--card-border)',
                  borderRadius: 'var(--radius-md)',
                  boxShadow: 'var(--shadow-lg)',
                  zIndex: 200,
                  padding: '16px',
                  maxHeight: '400px',
                  overflowY: 'auto'
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', borderBottom: '1px solid var(--card-border)', paddingBottom: '8px' }}>
                    <strong style={{ fontSize: '13px' }}>System Alerts ({lowStockAlerts.length})</strong>
                    <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Real-time</span>
                  </div>
                  
                  {lowStockAlerts.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '12px 0', fontSize: '12px', color: 'var(--text-secondary)' }}>
                      All items have optimal stock levels.
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      {lowStockAlerts.map(alert => (
                        <div 
                          key={alert.id}
                          style={{
                            display: 'flex',
                            gap: '10px',
                            background: 'var(--bg-primary)',
                            padding: '10px',
                            borderRadius: 'var(--radius-sm)',
                            borderLeft: '3px solid var(--danger)',
                            fontSize: '12px'
                          }}
                        >
                          <AlertTriangle size={16} style={{ color: 'var(--danger)', flexShrink: 0 }} />
                          <span style={{ color: 'var(--text-primary)' }}>{alert.text}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Mini profile avatar indicator */}
            <div 
              style={{ display: 'flex', alignItems: 'center', gap: '10px', borderLeft: '1px solid var(--card-border)', paddingLeft: '16px', height: '32px' }}
            >
              <div 
                onClick={() => onTabChange('Profile')}
                style={{ width: '32px', height: '32px', cursor: 'pointer', borderRadius: '50%', background: 'linear-gradient(135deg, var(--primary), var(--secondary))', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '12px', fontWeight: 700 }}
              >
                <span style={{ display: 'flex', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
                  {getInitials(currentUser?.name)}
                </span>
              </div>
            </div>

          </div>
        </header>

        <main className="content-pane">
          {children}
        </main>
      </div>

    </div>
  );
}
