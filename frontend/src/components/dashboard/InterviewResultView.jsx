import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const InterviewResultView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedQ, setExpandedQ] = useState(null);
    const [activeTab, setActiveTab] = useState('summary'); // 'summary' | 'breakdown' | 'chat'

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                const res = await fetch(`${API_URL}/api/interview/session/${id}`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) setResult(data);
                else { alert(data.message); navigate('/dashboard/interviews'); }
            } catch (err) {
                console.error(err);
                navigate('/dashboard/interviews');
            } finally {
                setLoading(false);
            }
        };
        fetchResult();
    }, [id, navigate]);

    if (loading) return (
        <div style={page}>
            <div style={spinner} />
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (!result) return null;

    const { feedback, messages, targetRole, interviewType, status, score } = result;
    let finalScore = feedback?.score || score || 0;
    
    // Ensure the score mathematically aligns with the question breakdown if available
    if (feedback?.questionBreakdown && feedback.questionBreakdown.length > 0) {
        const total = feedback.questionBreakdown.reduce((sum, q) => sum + (q.score || 0), 0);
        finalScore = Math.round(total / feedback.questionBreakdown.length);
    }

    return (
        <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 100%)', fontFamily: "'Inter', 'Segoe UI', sans-serif", color: '#f1f5f9' }}>
            {/* Sticky Header */}
            <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(10,15,30,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button onClick={() => navigate(-1)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
                        ← Back
                    </button>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>AI Interview Result</div>
                        <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600, textTransform: 'capitalize' }}>
                            {interviewType} Interview · {targetRole} · Status: <span style={{ color: status === 'completed' ? '#22c55e' : '#f97316' }}>{status}</span>
                        </div>
                    </div>
                </div>

                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <div style={{ fontWeight: 800, fontSize: '1.2rem', color: '#bf4624' }}>Score: {finalScore}%</div>
                </div>
            </div>

            {/* Content */}
            <div style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 20px 60px' }}>
                
                {/* Tabs */}
                <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', background: 'rgba(255,255,255,0.02)', padding: '8px', borderRadius: '12px' }}>
                    {[
                        { id: 'summary', label: '📊 Summary & Feedback' },
                        { id: 'breakdown', label: '📝 Question Breakdown' },
                        { id: 'chat', label: '💬 Chat Transcript' }
                    ].map(t => (
                        <button
                            key={t.id}
                            onClick={() => setActiveTab(t.id)}
                            style={{ 
                                flex: 1, 
                                padding: '12px', 
                                borderRadius: '8px', 
                                border: 'none', 
                                cursor: 'pointer', 
                                fontWeight: 700, 
                                fontSize: '0.9rem', 
                                background: activeTab === t.id ? '#bf4624' : 'transparent', 
                                color: activeTab === t.id ? '#fff' : '#94a3b8', 
                                transition: 'all 0.2s' 
                            }}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* Summary Tab */}
                {activeTab === 'summary' && feedback && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        {feedback.summary && (
                            <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: '16px', padding: '24px', border: '1px solid rgba(255,255,255,0.06)' }}>
                                <h3 style={{ fontSize: '1.1rem', marginBottom: '12px', color: '#e2e8f0' }}>Overall Performance</h3>
                                <p style={{ color: '#cbd5e1', lineHeight: 1.6, fontSize: '0.95rem' }}>{feedback.summary}</p>
                            </div>
                        )}

                        <div style={{ display: 'flex', gap: '20px' }}>
                            {feedback.strengths && feedback.strengths.length > 0 && (
                                <div style={{ flex: 1, background: 'rgba(34,197,94,0.05)', borderRadius: '16px', padding: '24px', border: '1px solid rgba(34,197,94,0.15)' }}>
                                    <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: '#22c55e' }}>✨ Strengths</h3>
                                    <ul style={{ paddingLeft: '20px', color: '#cbd5e1', lineHeight: 1.6, fontSize: '0.95rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {feedback.strengths.map((s, i) => <li key={i}>{s}</li>)}
                                    </ul>
                                </div>
                            )}

                            {feedback.weaknesses && feedback.weaknesses.length > 0 && (
                                <div style={{ flex: 1, background: 'rgba(239,68,68,0.05)', borderRadius: '16px', padding: '24px', border: '1px solid rgba(239,68,68,0.15)' }}>
                                    <h3 style={{ fontSize: '1.1rem', marginBottom: '16px', color: '#ef4444' }}>📈 Areas for Improvement</h3>
                                    <ul style={{ paddingLeft: '20px', color: '#cbd5e1', lineHeight: 1.6, fontSize: '0.95rem', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                        {feedback.weaknesses.map((w, i) => <li key={i}>{w}</li>)}
                                    </ul>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* Question Breakdown Tab */}
                {activeTab === 'breakdown' && feedback?.questionBreakdown && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {feedback.questionBreakdown.length === 0 && (
                            <div style={{ textAlign: 'center', padding: '40px', color: '#64748b' }}>No question breakdown available.</div>
                        )}
                        {feedback.questionBreakdown.map((q, i) => {
                            const isOpen = expandedQ === i;
                            return (
                                <div key={i} style={{ borderRadius: '16px', overflow: 'hidden', border: '1px solid rgba(255,255,255,0.06)', background: 'rgba(255,255,255,0.02)', transition: 'all 0.2s' }}>
                                    <button
                                        onClick={() => setExpandedQ(isOpen ? null : i)}
                                        style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 22px', background: 'transparent', border: 'none', cursor: 'pointer', boxSizing: 'border-box' }}
                                    >
                                        <span style={{ background: 'rgba(191,70,36,0.15)', color: '#bf4624', padding: '2px 10px', borderRadius: '99px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', flexShrink: 0 }}>
                                            Q{i + 1}
                                        </span>
                                        <span style={{ flex: 1, color: '#cbd5e1', fontWeight: 600, fontSize: '0.95rem', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isOpen ? 'normal' : 'nowrap' }}>
                                            {q.question}
                                        </span>
                                        <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#f97316', marginRight: '10px' }}>
                                            {q.score !== undefined ? `${q.score}/100` : ''}
                                        </span>
                                        <span style={{ color: '#334155', fontSize: '0.9rem', flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }}>▼</span>
                                    </button>

                                    {isOpen && (
                                        <div style={{ padding: '0 22px 24px', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                                            <div style={{ marginTop: '20px', background: 'rgba(56,189,248,0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(56,189,248,0.1)', color: '#bae6fd', fontSize: '0.9rem', lineHeight: 1.6 }}>
                                                <strong style={{ color: '#38bdf8' }}>Your Answer:</strong><br />
                                                {q.answer || 'No answer provided'}
                                            </div>
                                            
                                            <div style={{ marginTop: '12px', background: 'rgba(249,115,22,0.05)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(249,115,22,0.1)', color: '#fed7aa', fontSize: '0.9rem', lineHeight: 1.6 }}>
                                                <strong style={{ color: '#f97316' }}>Feedback:</strong><br />
                                                {q.feedback || 'No feedback available'}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Chat Tab */}
                {activeTab === 'chat' && (
                    <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: '16px', padding: '24px', border: '1px solid rgba(255,255,255,0.06)', display: 'flex', flexDirection: 'column', gap: '16px' }}>
                        {(!messages || messages.length === 0) && (
                            <div style={{ textAlign: 'center', padding: '20px', color: '#64748b' }}>No messages recorded.</div>
                        )}
                        {messages?.map((msg, i) => {
                            const isInterviewer = msg.role === 'interviewer';
                            return (
                                <div key={i} style={{ display: 'flex', justifyContent: isInterviewer ? 'flex-start' : 'flex-end' }}>
                                    <div style={{ 
                                        maxWidth: '75%', 
                                        padding: '14px 18px', 
                                        borderRadius: '16px', 
                                        background: isInterviewer ? 'rgba(51,65,85,0.4)' : '#bf4624',
                                        color: '#fff',
                                        fontSize: '0.95rem',
                                        lineHeight: 1.5,
                                        borderBottomLeftRadius: isInterviewer ? '4px' : '16px',
                                        borderBottomRightRadius: !isInterviewer ? '4px' : '16px'
                                    }}>
                                        <div style={{ fontSize: '0.7rem', color: isInterviewer ? '#94a3b8' : 'rgba(255,255,255,0.7)', marginBottom: '4px', fontWeight: 700, textTransform: 'uppercase' }}>
                                            {isInterviewer ? 'AI Interviewer' : 'You'}
                                        </div>
                                        {msg.text}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
};

const page = {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 100%)',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    fontFamily: "'Inter', sans-serif",
};

const spinner = {
    width: '48px',
    height: '48px',
    border: '4px solid rgba(255,255,255,0.08)',
    borderTop: '4px solid #bf4624',
    borderRadius: '50%',
    animation: 'spin 0.9s linear infinite',
};

export default InterviewResultView;
