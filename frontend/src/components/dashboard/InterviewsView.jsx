import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Award, Shield, UserCheck, Calendar, Lock, Play, ArrowRight, Loader2 } from 'lucide-react';
import ProGate from './ProGate';

export const InterviewsView = () => {
    const navigate = useNavigate();
    const [resumes, setResumes] = useState([]);
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedRole, setSelectedRole] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

                // Fetch resumes to get target roles
                const resResumes = await fetch(`${API_URL}/api/resume`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const dataResumes = await resResumes.json();
                if (resResumes.ok) {
                    setResumes(dataResumes);
                    if (dataResumes.length > 0) {
                        setSelectedRole(dataResumes[0].targetRole || 'Software Engineer');
                    }
                }

                // Fetch interview history to calculate cooldowns
                const resHistory = await fetch(`${API_URL}/api/interview/history`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const dataHistory = await resHistory.json();
                if (resHistory.ok) {
                    setHistory(dataHistory);
                }
            } catch (err) {
                console.error('Failed to load interviews state:', err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Calculate cooldown for a given type ('skill', 'role', 'personal')
    const getCooldownState = (type) => {
        // Bypass cooldown on frontend during development/local testing
        const isDev = import.meta.env.DEV || window.location.hostname === 'localhost';
        if (isDev) {
            return { isLocked: false, remainingHours: 0 };
        }

        const completedSessions = history.filter(s => s.interviewType === type && s.status === 'completed');
        if (completedSessions.length === 0) {
            return { isLocked: false, remainingHours: 0 };
        }

        const latest = completedSessions[0]; // sorted by createdAt desc on backend
        const lastCreated = new Date(latest.createdAt).getTime();
        const threeDaysMs = 3 * 24 * 60 * 60 * 1000;
        const elapsed = Date.now() - lastCreated;

        if (elapsed < threeDaysMs) {
            const remainingMs = threeDaysMs - elapsed;
            const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
            return { 
                isLocked: true, 
                remainingHours, 
                nextAvailableDate: new Date(lastCreated + threeDaysMs).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
            };
        }

        return { isLocked: false, remainingHours: 0 };
    };

    const handleLaunchInterview = async (type) => {
        const cooldown = getCooldownState(type);
        if (cooldown.isLocked) {
            alert(`⚠️ Cooldown Active: You have completed a ${type} interview recently. Please wait ${cooldown.remainingHours} hours.`);
            return;
        }

        // Navigate to Interview Arena, passing type in state or search params
        navigate('/dashboard/interview/take', { state: { interviewType: type, targetRole: selectedRole } });
    };

    if (loading) {
        return (
            <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={styles.editorialSpinner} />
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    const skillCooldown = getCooldownState('skill');
    const roleCooldown = getCooldownState('role');
    const personalCooldown = getCooldownState('personal');

    const options = [
        {
            type: 'skill',
            title: '🎙️ Skill-Based Technical Interview',
            description: 'Focused directly on your core technical stack, listed capabilities, and identified skill gaps.',
            cooldown: skillCooldown,
            icon: <Award style={{ width: '24px', height: '24px', color: '#bf4624' }} />,
            color: 'rgba(191,70,36,0.06)'
        },
        {
            type: 'role',
            title: '💼 Dream Role Alignment Interview',
            description: 'Assess system design, engineering architecture depth, and suitability for your targeted dream role.',
            cooldown: roleCooldown,
            icon: <Shield style={{ width: '24px', height: '24px', color: '#6366f1' }} />,
            color: 'rgba(99,102,241,0.06)',
            hasRoleSelector: true
        },
        {
            type: 'personal',
            title: '👤 Personal & Behavioral Interview',
            description: 'Warm cultural fit, standard STAR-method responses, resume projects walk-throughs, and leadership assessment.',
            cooldown: personalCooldown,
            icon: <UserCheck style={{ width: '24px', height: '24px', color: '#10b981' }} />,
            color: 'rgba(16,185,129,0.06)'
        }
    ];

    return (
        <ProGate feature="AI Interviews">
            <div style={styles.page}>
                <div style={styles.header}>
                    <h1 style={styles.title}>AI Live Mock Interviews</h1>
                    <p style={styles.subtitle}>
                        Conduct immersive, 5-minute proctored live voice mock interviews. Our AI adapts to your resume and provides robust technical feedback logs.
                    </p>
                </div>

                {resumes.length === 0 ? (
                    <div style={styles.noResumeCard}>
                        <div style={{ fontSize: '2.5rem', marginBottom: '16px' }}>📁</div>
                        <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginBottom: '8px' }}>Resume Upload Required</h3>
                        <p style={{ color: '#6b6a67', fontSize: '0.9rem', marginBottom: '20px' }}>
                            You must upload your resume before starting an AI mock interview, so the interviewer can adapt to your projects and tech stack.
                        </p>
                        <button onClick={() => navigate('/dashboard/resumes')} style={styles.uploadBtn}>
                            Upload Resume now
                        </button>
                    </div>
                ) : (
                    <div style={styles.grid}>
                        {options.map((opt) => (
                            <div key={opt.type} style={{
                                ...styles.card,
                                opacity: opt.cooldown.isLocked ? 0.8 : 1
                            }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
                                    <div style={{ ...styles.iconWrapper, background: opt.color }}>
                                        {opt.icon}
                                    </div>
                                    {opt.cooldown.isLocked ? (
                                        <span style={styles.lockBadge}>
                                            <Lock size={12} style={{ marginRight: '4px' }} /> Locked
                                        </span>
                                    ) : (
                                        <span style={styles.readyBadge}>Ready</span>
                                    )}
                                </div>

                                <h3 style={styles.cardTitle}>{opt.title}</h3>
                                <p style={styles.cardDesc}>{opt.description}</p>

                                {opt.hasRoleSelector && (
                                    <div style={styles.selectorWrapper}>
                                        <label style={styles.selectorLabel}>Dream Role Target:</label>
                                        <select 
                                            value={selectedRole} 
                                            onChange={(e) => setSelectedRole(e.target.value)}
                                            style={styles.select}
                                            disabled={opt.cooldown.isLocked}
                                        >
                                            {resumes.map((r, i) => (
                                                <option key={i} value={r.targetRole || 'Software Engineer'}>
                                                    {r.targetRole || 'Software Engineer'}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                )}

                                <div style={{ marginTop: 'auto', paddingTop: '24px' }}>
                                    {opt.cooldown.isLocked ? (
                                        <div style={styles.lockInfo}>
                                            <Calendar size={14} style={{ marginRight: '6px', flexShrink: 0 }} />
                                            <div>
                                                <div>Cooldown active (1 per 3 days)</div>
                                                <div style={{ fontSize: '0.78rem', color: '#991b1b', fontWeight: 700 }}>
                                                    Available: {opt.cooldown.nextAvailableDate} ({opt.cooldown.remainingHours}h left)
                                                </div>
                                            </div>
                                        </div>
                                    ) : (
                                        <button 
                                            onClick={() => handleLaunchInterview(opt.type)}
                                            style={{
                                                ...styles.launchBtn,
                                                background: opt.type === 'skill' ? '#bf4624' : opt.type === 'role' ? '#6366f1' : '#10b981'
                                            }}
                                        >
                                            Start 5-Min Live Session <ArrowRight size={16} style={{ marginLeft: '6px' }} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* History Section */}
                <div style={{ marginTop: '48px' }}>
                    <h3 style={styles.historyTitle}>Past Interview Sessions</h3>
                    <div style={styles.historyTableWrapper}>
                        <table style={styles.table}>
                            <thead>
                                <tr>
                                    {['Date', 'Type', 'Target Role', 'Violations', 'Score', 'Status', 'Action'].map(h => (
                                        <th key={h} style={styles.th}>{h}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody>
                                {history.map((s, idx) => (
                                    <tr key={idx} style={styles.tr}>
                                        <td style={styles.td}>{new Date(s.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</td>
                                        <td style={styles.td}>
                                            <span style={{ 
                                                padding: '3px 8px', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 800, textTransform: 'uppercase',
                                                background: s.interviewType === 'skill' ? 'rgba(191,70,36,0.1)' : s.interviewType === 'role' ? 'rgba(99,102,241,0.1)' : 'rgba(16,185,129,0.1)',
                                                color: s.interviewType === 'skill' ? '#bf4624' : s.interviewType === 'role' ? '#6366f1' : '#10b981'
                                            }}>
                                                {s.interviewType || 'personal'}
                                            </span>
                                        </td>
                                        <td style={styles.td}><strong>{s.targetRole}</strong></td>
                                        <td style={styles.td}>{s.proctoringViolations}</td>
                                        <td style={styles.td}>
                                            {s.feedback?.score !== undefined ? (
                                                <strong style={{ color: '#bf4624', fontSize: '1rem' }}>{s.feedback.score}%</strong>
                                            ) : (
                                                <span style={{ color: '#6b6a67' }}>—</span>
                                            )}
                                        </td>
                                        <td style={styles.td}>
                                            <span style={{
                                                fontWeight: 700,
                                                color: s.status === 'completed' ? '#10b981' : '#bf4624'
                                            }}>
                                                {s.status}
                                            </span>
                                        </td>
                                        <td style={styles.td}>
                                            {s.status === 'completed' && (
                                                <button
                                                    onClick={() => window.open(`/dashboard/interview-result/${s._id}`, '_blank')}
                                                    style={{ background: 'transparent', border: '1px solid #e0d9cf', borderRadius: '6px', padding: '6px 12px', fontSize: '0.8rem', fontWeight: 700, cursor: 'pointer', color: '#111110', transition: 'all 0.2s' }}
                                                >
                                                    View Details
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                                {history.length === 0 && (
                                    <tr>
                                        <td colSpan="7" style={{ padding: '32px', textAlign: 'center', color: '#6b6a67' }}>
                                            No past mock interviews conducted yet. Choose an option above to launch your first session.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </ProGate>
    );
};

const styles = {
    page: {
        fontFamily: "'Inter', sans-serif",
        color: '#111110'
    },
    header: {
        marginBottom: '36px'
    },
    title: {
        fontSize: '2.25rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        marginBottom: '8px',
        color: '#111110'
    },
    subtitle: {
        fontSize: '1rem',
        color: '#6b6a67',
        lineHeight: 1.6,
        maxWidth: '750px'
    },
    editorialSpinner: {
        width: '40px',
        height: '40px',
        border: '3px solid #e0d9cf',
        borderTop: '3px solid #bf4624',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite'
    },
    noResumeCard: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '20px',
        padding: '40px',
        textAlign: 'center',
        maxWidth: '480px',
        margin: '40px auto 0'
    },
    uploadBtn: {
        background: '#bf4624',
        color: '#fff',
        border: 'none',
        padding: '12px 24px',
        borderRadius: '10px',
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 4px 12px rgba(191,70,36,0.15)'
    },
    grid: {
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '24px',
        marginBottom: '40px'
    },
    card: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '20px',
        padding: '32px',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 4px 20px rgba(0,0,0,0.01)',
        transition: 'all 0.2s'
    },
    iconWrapper: {
        width: '48px',
        height: '48px',
        borderRadius: '12px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
    },
    lockBadge: {
        background: 'rgba(239,68,68,0.1)',
        color: '#ef4444',
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '0.72rem',
        fontWeight: 700,
        display: 'inline-flex',
        alignItems: 'center'
    },
    readyBadge: {
        background: 'rgba(16,185,129,0.1)',
        color: '#10b981',
        padding: '4px 10px',
        borderRadius: '20px',
        fontSize: '0.72rem',
        fontWeight: 700
    },
    cardTitle: {
        fontSize: '1.2rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        marginBottom: '10px',
        color: '#111110'
    },
    cardDesc: {
        fontSize: '0.88rem',
        color: '#6b6a67',
        lineHeight: 1.5,
        marginBottom: '20px'
    },
    selectorWrapper: {
        marginBottom: '20px'
    },
    selectorLabel: {
        display: 'block',
        fontSize: '0.78rem',
        fontWeight: 700,
        color: '#6b6a67',
        marginBottom: '6px'
    },
    select: {
        width: '100%',
        padding: '10px',
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '8px',
        fontSize: '0.85rem',
        color: '#111110',
        outline: 'none'
    },
    lockInfo: {
        display: 'flex',
        alignItems: 'flex-start',
        background: 'rgba(239,68,68,0.05)',
        border: '1px solid rgba(239,68,68,0.15)',
        borderRadius: '10px',
        padding: '12px',
        fontSize: '0.82rem',
        color: '#991b1b'
    },
    launchBtn: {
        width: '100%',
        color: '#fff',
        border: 'none',
        padding: '14px',
        borderRadius: '10px',
        fontWeight: 700,
        fontSize: '0.9rem',
        cursor: 'pointer',
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4px 12px rgba(0,0,0,0.05)'
    },
    historyTitle: {
        fontSize: '1.4rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        marginBottom: '20px'
    },
    historyTableWrapper: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        overflow: 'hidden'
    },
    table: {
        width: '100%',
        borderCollapse: 'collapse',
        textAlign: 'left'
    },
    th: {
        padding: '14px 20px',
        fontSize: '0.8rem',
        color: '#6b6a67',
        fontWeight: 700,
        background: '#fcfaf7',
        borderBottom: '1px solid #e0d9cf'
    },
    tr: {
        borderBottom: '1px solid #f1f5f9'
    },
    td: {
        padding: '14px 20px',
        fontSize: '0.88rem'
    }
};
