import React from 'react';
import { useOutletContext } from 'react-router-dom';

export const SettingsView = () => {
  const { user } = useOutletContext();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px', maxWidth: '800px' }}>
      <div className="glass-card" style={{ background: '#fff', padding: '32px', borderRadius: '16px', border: '1px solid var(--card-border)' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '24px' }}>Account Subscription</h3>
        <div style={{ padding: '20px', background: user?.isPro ? '#f0fdf4' : '#f8fafc', borderRadius: '12px', border: `1px solid ${user?.isPro ? '#dcfce7' : '#e2e8f0'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
            <div style={{ fontWeight: 700 }}>Current Plan</div>
            <div style={{ padding: '4px 12px', borderRadius: '20px', background: user?.isPro ? '#10b981' : '#64748b', color: '#fff', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase' }}>
              {user?.isPro ? (user.proPlan === 'full_access' ? 'Full Monthly Access' : 'Basic Pro') : 'Free Tier'}
            </div>
          </div>
          {user?.proExpiresAt && (
            <div style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
              Expires on: {new Date(user.proExpiresAt).toLocaleDateString()}
            </div>
          )}
          {!user?.isPro && (
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '8px' }}>
              Upgrade to Premium to unlock detailed market analysis and unlimited roadmap focus.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
