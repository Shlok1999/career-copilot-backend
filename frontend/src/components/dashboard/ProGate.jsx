import React from 'react';
import { useOutletContext } from 'react-router-dom';

/**
 * Wrap any Pro-only view with this component.
 * It reads `isPro` from the Dashboard outlet context and shows an upgrade wall if not Pro.
 * Usage: <ProGate><YourView /></ProGate>
 */
const ProGate = ({ children, feature = 'this feature' }) => {
    const ctx = useOutletContext() || {};
    const isPro = ctx.isPro || ctx.user?.isPro;

    if (isPro) return children;

    const handleUpgrade = () => {
        if (ctx.handleWaitlist) ctx.handleWaitlist(99, 'full_access');
    };

    return (
        <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '55vh',
        }}>
            <div style={{
                background: '#fff',
                border: '1px solid #e2e8f0',
                borderRadius: '24px',
                padding: '56px 48px',
                textAlign: 'center',
                maxWidth: '460px',
                width: '100%',
                boxShadow: '0 8px 40px rgba(0,0,0,0.06)',
            }}>
                {/* Lock icon */}
                <div style={{
                    width: '72px', height: '72px', borderRadius: '20px',
                    background: 'linear-gradient(135deg, #fef3c7, #fed7aa)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 20px', fontSize: '2rem'
                }}>
                    🔒
                </div>

                <h2 style={{ fontSize: '1.5rem', fontWeight: 900, marginBottom: '10px', color: '#0f172a' }}>
                    Pro Feature
                </h2>
                <p style={{ color: '#64748b', fontSize: '0.95rem', lineHeight: 1.7, marginBottom: '28px' }}>
                    <strong style={{ color: '#0f172a' }}>{feature}</strong> is part of the{' '}
                    <span style={{ color: '#ea580c', fontWeight: 700 }}>SlashCareers Pro Plan</span>.
                    Upgrade to unlock Roadmaps, MCQ Assessments, Progress Tracking, and more.
                </p>

                {/* Feature list */}
                <div style={{ background: '#f8fafc', borderRadius: '14px', padding: '16px 20px', marginBottom: '28px', textAlign: 'left' }}>
                    {[
                        '✅ MCQ Assessments (1/day)',
                        '✅ Skill Roadmaps',
                        '✅ Progress Tracker',
                        '✅ Resume Enhancement',
                        '✅ Career Tracking',
                    ].map((item) => (
                        <div key={item} style={{ fontSize: '0.875rem', color: '#334155', fontWeight: 600, padding: '5px 0' }}>
                            {item}
                        </div>
                    ))}
                </div>

                <button
                    onClick={handleUpgrade}
                    style={{
                        width: '100%',
                        background: 'linear-gradient(135deg, #f97316, #ea580c)',
                        color: '#fff',
                        border: 'none',
                        padding: '15px',
                        borderRadius: '14px',
                        fontSize: '1rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                        boxShadow: '0 6px 20px rgba(249,115,22,0.3)',
                    }}
                >
                    Upgrade to Pro — ₹99/month
                </button>
                <p style={{ marginTop: '12px', fontSize: '0.78rem', color: '#94a3b8' }}>
                    One-time setup · Cancel anytime
                </p>
            </div>
        </div>
    );
};

export default ProGate;
