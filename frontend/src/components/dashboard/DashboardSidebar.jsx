import React from 'react';
import { Link } from 'react-router-dom';
import { LogOut, CheckCircle } from 'lucide-react';
import logoUrl from '../../assets/logo_playtree.png';

export const DashboardSidebar = ({ 
  sidebarOpen, 
  setSidebarOpen, 
  tabs, 
  activeTab, 
  user, 
  isPro,
  loadingWaitlist, 
  handleWaitlist, 
  handleLogout 
}) => {
  return (
    <aside style={{
      width: '260px',
      background: '#fff',
      borderRight: '1px solid var(--card-border)',
      display: 'flex',
      flexDirection: 'column',
      padding: '24px 0',
      position: 'fixed',
      top: 0,
      left: 0,
      height: '100vh',
      zIndex: 50,
      transition: 'transform 0.3s ease',
      transform: sidebarOpen ? 'translateX(0)' : 'translateX(-100%)',
    }} className="sidebar">
      <div style={{ padding: '0 24px', display: 'flex', alignItems: 'center', marginBottom: '40px' }}>
        <img src={logoUrl} alt="Playtree Logo" style={{ height: '48px', width: 'auto', objectFit: 'contain' }} />
      </div>

      <nav style={{ flex: 1, padding: '0 12px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
        {tabs.map((tab) => {
          const isLocked = tab.proOnly && !isPro;
          const isActive = activeTab === tab.id;

          if (isLocked) {
            return (
              <div
                key={tab.id}
                title="Upgrade to Pro (₹99/month) to unlock"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                  color: '#cbd5e1',
                  cursor: 'not-allowed',
                  opacity: 0.55,
                  position: 'relative',
                  userSelect: 'none',
                }}
              >
                {tab.icon}
                {tab.label}
                <span style={{
                  marginLeft: 'auto',
                  fontSize: '0.6rem',
                  fontWeight: 800,
                  background: 'linear-gradient(135deg, #f59e0b, #ea580c)',
                  color: '#fff',
                  padding: '2px 6px',
                  borderRadius: '4px',
                  letterSpacing: '0.05em',
                  textTransform: 'uppercase',
                }}>PRO</span>
              </div>
            );
          }

          return (
            <Link
              key={tab.id}
              to={tab.path}
              onClick={() => setSidebarOpen(false)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '12px',
                padding: '12px 16px',
                borderRadius: '8px',
                width: '100%',
                textAlign: 'left',
                fontSize: '0.95rem',
                fontWeight: 600,
                color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)',
                background: isActive ? 'rgba(249, 115, 22, 0.1)' : 'transparent',
                transition: 'all 0.2s ease',
                border: 'none',
                cursor: 'pointer',
                textDecoration: 'none'
              }}
            >
              {tab.icon}
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div style={{ padding: '0 12px', marginTop: 'auto' }}>
        {!user?.isPro && !user?.isOnWaitlist && (
          <div style={{ background: 'linear-gradient(135deg, #f59e0b, #ea580c)', padding: '16px', borderRadius: '12px', color: '#fff', marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 700, marginBottom: '8px', fontSize: '0.95rem' }}>Premium Access</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button disabled={loadingWaitlist} onClick={() => handleWaitlist(49, 'basic')} style={{ width: '100%', padding: '10px', borderRadius: '8px', background: 'rgba(255,255,255,0.15)', color: '#fff', border: '1px solid rgba(255,255,255,0.3)', fontWeight: 600, cursor: 'pointer', fontSize: '0.85rem', textAlign: 'left' }}>
                <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Resume Analysis</div>
                <div>₹49 <span style={{ fontSize: '0.7rem', fontWeight: 400 }}>per resume</span></div>
              </button>
              <button disabled={loadingWaitlist} onClick={() => handleWaitlist(99, 'full_access')} style={{ width: '100%', padding: '10px', borderRadius: '8px', background: '#fff', color: '#ea580c', border: 'none', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', textAlign: 'left' }}>
                <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>Complete Module</div>
                <div>₹99 <span style={{ fontSize: '0.7rem', fontWeight: 400 }}>/ month</span></div>
              </button>
            </div>
          </div>
        )}
        {user?.isOnWaitlist && (
          <div style={{ background: 'rgba(16, 185, 129, 0.1)', border: '1px solid #10b981', padding: '16px', borderRadius: '12px', color: '#047857', marginBottom: '16px' }}>
            <h4 style={{ fontWeight: 700, marginBottom: '8px', fontSize: '0.95rem', display: 'flex', alignItems: 'center', gap: '6px' }}><CheckCircle className="w-4 h-4" /> Waitlist Joined!</h4>
            <p style={{ fontSize: '0.8rem', lineHeight: 1.4 }}>Thank you! You have secured early access to our premium features.</p>
          </div>
        )}
        <button
          onClick={handleLogout}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            padding: '12px 16px',
            borderRadius: '8px',
            width: '100%',
            textAlign: 'left',
            fontSize: '0.95rem',
            fontWeight: 600,
            color: 'var(--text-secondary)',
            border: 'none',
            background: 'transparent',
            cursor: 'pointer'
          }}
        >
          <LogOut className="w-5 h-5" />
          Log out
        </button>
      </div>
    </aside>
  );
};
