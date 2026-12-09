import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import ProGate from './ProGate';

export const ProgressTrackerView = () => {
    const navigate = useNavigate();
    const [tests, setTests] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                const res = await fetch(`${API_URL}/api/tests/history`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) setTests(data);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

    // Compute overall stats
    const totalTests = tests.length;
    const passed = tests.filter(t => t.status === 'completed').length;
    const avgScore = totalTests > 0 ? Math.round(tests.reduce((a, b) => a + b.score, 0) / totalTests) : 0;
    const bestScore = totalTests > 0 ? Math.max(...tests.map(t => t.score)) : 0;

    if (loading) return (
        <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-secondary)' }}>
            Loading your progress...
        </div>
    );

    return (
        <ProGate feature="Progress Tracker">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
            {/* Header */}
            <div>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginBottom: '6px' }}>Progress Tracker</h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>
                    All your completed assessments and performance history.
                </p>
            </div>

            {totalTests === 0 ? (
                <div style={{ background: '#fff', border: '1px solid var(--card-border)', borderRadius: '20px', padding: '60px', textAlign: 'center' }}>
                    <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
                    <h3 style={{ fontWeight: 700, marginBottom: '8px' }}>No Tests Yet</h3>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: '360px', margin: '0 auto 24px', fontSize: '0.9rem', lineHeight: 1.6 }}>
                        Complete your first assessment to see your progress and performance here.
                    </p>
                    <button
                        onClick={() => navigate('/dashboard/assessments')}
                        style={{ background: 'var(--accent-primary)', color: '#fff', border: 'none', padding: '12px 28px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}
                    >
                        Go to Assessments
                    </button>
                </div>
            ) : (
                <>
                    {/* Stats Cards */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '16px' }}>
                        {[
                            { label: 'Tests Taken', value: totalTests, color: '#6366f1', emoji: '📝' },
                            { label: 'Tests Passed', value: passed, color: '#22c55e', emoji: '✅' },
                            { label: 'Average Score', value: `${avgScore}%`, color: '#f97316', emoji: '📊' },
                            { label: 'Best Score', value: `${bestScore}%`, color: '#eab308', emoji: '🏆' },
                        ].map((stat) => (
                            <div key={stat.label} style={{ background: '#fff', border: '1px solid var(--card-border)', borderRadius: '16px', padding: '24px 20px', textAlign: 'center' }}>
                                <div style={{ fontSize: '1.8rem', marginBottom: '8px' }}>{stat.emoji}</div>
                                <div style={{ fontSize: '2rem', fontWeight: 900, color: stat.color, lineHeight: 1 }}>{stat.value}</div>
                                <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', fontWeight: 600, marginTop: '6px', textTransform: 'uppercase', letterSpacing: '0.06em' }}>{stat.label}</div>
                            </div>
                        ))}
                    </div>

                    {/* Test History List */}
                    <div style={{ background: '#fff', border: '1px solid var(--card-border)', borderRadius: '20px', overflow: 'hidden' }}>
                        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--card-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <h3 style={{ fontWeight: 700, fontSize: '1rem' }}>Test History</h3>
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{totalTests} attempts</span>
                        </div>

                        <div>
                            {tests.map((test, idx) => {
                                const passed = test.score >= 50;
                                const date = new Date(test.testDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

                                return (
                                    <div
                                        key={test._id}
                                        style={{ display: 'flex', alignItems: 'center', gap: '20px', padding: '18px 24px', borderBottom: idx < tests.length - 1 ? '1px solid var(--card-border)' : 'none', transition: 'background 0.2s' }}
                                        onMouseEnter={e => e.currentTarget.style.background = '#f8fafc'}
                                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                                    >
                                        {/* Score Circle */}
                                        <div style={{ width: '56px', height: '56px', minWidth: '56px', borderRadius: '50%', background: passed ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', border: `2px solid ${passed ? '#22c55e' : '#ef4444'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column' }}>
                                            <div style={{ fontSize: '1rem', fontWeight: 900, color: passed ? '#22c55e' : '#ef4444', lineHeight: 1 }}>{test.score}%</div>
                                        </div>

                                        {/* Info */}
                                        <div style={{ flex: 1, minWidth: 0 }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px', flexWrap: 'wrap' }}>
                                                <span style={{ background: passed ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', color: passed ? '#15803d' : '#b91c1c', padding: '2px 10px', borderRadius: '99px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                                                    {passed ? 'Passed' : 'Failed'}
                                                </span>
                                                <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{date}</span>
                                            </div>
                                            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                                                {(test.skills || []).slice(0, 4).map((skill, i) => (
                                                    <span key={i} style={{ background: '#f1f5f9', color: '#475569', padding: '2px 8px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600 }}>
                                                        {skill}
                                                    </span>
                                                ))}
                                                {(test.skills || []).length > 4 && (
                                                    <span style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>+{test.skills.length - 4} more</span>
                                                )}
                                            </div>
                                        </div>

                                        {/* Score Bar */}
                                        <div style={{ width: '120px', flexShrink: 0 }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                                                <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{test.correctCount}/{test.totalCount}</span>
                                            </div>
                                            <div style={{ height: '6px', background: '#e2e8f0', borderRadius: '99px', overflow: 'hidden' }}>
                                                <div style={{ height: '100%', width: `${test.score}%`, background: test.score >= 50 ? '#22c55e' : '#ef4444', borderRadius: '99px', transition: 'width 0.6s ease' }} />
                                            </div>
                                        </div>

                                        {/* Actions Group */}
                                        <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                                            {test.score >= 50 && (
                                                <button
                                                    onClick={() => navigate('/dashboard/interviews')}
                                                    style={{ background: '#bf4624', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(191,70,36,0.2)' }}
                                                >
                                                    🎙️ AI Interviews
                                                </button>
                                            )}
                                            <button
                                                onClick={() => navigate(`/dashboard/assessments/review/${test._id}`)}
                                                style={{ background: 'var(--accent-primary)', color: '#fff', border: 'none', padding: '10px 18px', borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontSize: '0.85rem', whiteSpace: 'nowrap', boxShadow: '0 2px 8px rgba(249,115,22,0.2)' }}
                                            >
                                                Review →
                                            </button>
                                        </div>

                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </>
            )}
        </div>
        </ProGate>
    );
};
