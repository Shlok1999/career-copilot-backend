import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const TestReviewView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(true);
    const [expandedQ, setExpandedQ] = useState(null);
    const [filter, setFilter] = useState('all'); // 'all' | 'wrong' | 'correct'

    useEffect(() => {
        const fetchResult = async () => {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                const res = await fetch(`${API_URL}/api/tests/${id}/result`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) setResult(data);
                else { alert(data.message); navigate('/dashboard/assessments'); }
            } catch (err) {
                console.error(err);
                navigate('/dashboard/assessments');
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

    const passed = result.score >= 50;
    const filtered = result.details.filter(d => {
        if (filter === 'correct') return d.isCorrect;
        if (filter === 'wrong') return !d.isCorrect;
        return true;
    });

    return (
        <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 100%)', fontFamily: "'Inter', 'Segoe UI', sans-serif", color: '#f1f5f9' }}>
            {/* Sticky Header */}
            <div style={{ position: 'sticky', top: 0, zIndex: 100, background: 'rgba(10,15,30,0.95)', backdropFilter: 'blur(12px)', borderBottom: '1px solid rgba(255,255,255,0.06)', padding: '16px 32px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxSizing: 'border-box' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                    <button onClick={() => navigate(-1)} style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '8px 16px', borderRadius: '10px', cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem' }}>
                        ← Back
                    </button>
                    <div>
                        <div style={{ fontWeight: 800, fontSize: '1.1rem' }}>Answer Review</div>
                        <div style={{ fontSize: '0.75rem', color: '#475569', fontWeight: 600 }}>
                            Score: <span style={{ color: passed ? '#22c55e' : '#f97316' }}>{result.score}%</span>
                            {' · '}{result.correctCount}/{result.totalCount} correct
                        </div>
                    </div>
                </div>

                {/* Filter Tabs & Live Interview Button */}
                <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    {passed && (
                        <button
                            onClick={() => navigate('/dashboard/interviews')}
                            style={{ padding: '10px 20px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 800, fontSize: '0.85rem', background: '#bf4624', color: '#fff', boxShadow: '0 4px 12px rgba(191,70,36,0.3)' }}
                        >
                            🎙️ Go to AI Interviews Hub
                        </button>
                    )}
                    <div style={{ display: 'flex', gap: '8px' }}>
                        {[['all', 'All'], ['correct', '✅ Correct'], ['wrong', '❌ Wrong']].map(([val, label]) => (
                            <button
                                key={val}
                                onClick={() => setFilter(val)}
                                style={{ padding: '8px 16px', borderRadius: '10px', border: 'none', cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem', background: filter === val ? '#f97316' : 'rgba(255,255,255,0.05)', color: filter === val ? '#fff' : '#64748b', transition: 'all 0.2s' }}
                            >
                                {label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>


            {/* Content */}
            <div style={{ maxWidth: '860px', margin: '0 auto', padding: '32px 20px 60px' }}>
                <p style={{ color: '#475569', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '20px' }}>
                    {filtered.length} question{filtered.length !== 1 ? 's' : ''} · Click to expand
                </p>

                {filtered.map((d, i) => {
                    const realIdx = result.details.indexOf(d);
                    const isOpen = expandedQ === realIdx;
                    return (
                        <div key={realIdx} style={{ marginBottom: '10px', borderRadius: '16px', overflow: 'hidden', border: `1px solid ${d.isCorrect ? 'rgba(34,197,94,0.2)' : 'rgba(239,68,68,0.2)'}`, transition: 'all 0.2s' }}>
                            {/* Header Row */}
                            <button
                                onClick={() => setExpandedQ(isOpen ? null : realIdx)}
                                style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '14px', padding: '18px 22px', background: isOpen ? 'rgba(255,255,255,0.06)' : 'rgba(255,255,255,0.02)', border: 'none', cursor: 'pointer', boxSizing: 'border-box' }}
                            >
                                <span style={{ fontSize: '1.1rem', flexShrink: 0 }}>{d.isCorrect ? '✅' : '❌'}</span>
                                <span style={{ background: d.isCorrect ? 'rgba(34,197,94,0.15)' : 'rgba(239,68,68,0.15)', color: d.isCorrect ? '#22c55e' : '#ef4444', padding: '2px 10px', borderRadius: '99px', fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', flexShrink: 0 }}>
                                    Q{realIdx + 1}
                                </span>
                                <span style={{ flex: 1, color: '#cbd5e1', fontWeight: 600, fontSize: '0.95rem', textAlign: 'left', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: isOpen ? 'normal' : 'nowrap' }}>
                                    {d.question}
                                </span>
                                <span style={{ color: '#334155', fontSize: '0.9rem', flexShrink: 0, transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.25s' }}>▼</span>
                            </button>

                            {/* Expanded Body */}
                            {isOpen && (
                                <div style={{ padding: '0 22px 24px', background: 'rgba(255,255,255,0.02)', borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                                    {/* All Options */}
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', margin: '20px 0' }}>
                                        {d.options.map((opt, oi) => {
                                            const isCorrect = oi === d.correctAnswer;
                                            const isSelected = oi === d.selectedOption;
                                            let bg = 'rgba(255,255,255,0.02)', border = 'rgba(255,255,255,0.06)', labelColor = '#64748b';
                                            if (isCorrect) { bg = 'rgba(34,197,94,0.1)'; border = 'rgba(34,197,94,0.4)'; labelColor = '#22c55e'; }
                                            if (isSelected && !isCorrect) { bg = 'rgba(239,68,68,0.1)'; border = 'rgba(239,68,68,0.4)'; labelColor = '#ef4444'; }
                                            return (
                                                <div key={oi} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px 16px', borderRadius: '12px', background: bg, border: `1.5px solid ${border}` }}>
                                                    <div style={{ width: '26px', height: '26px', minWidth: '26px', borderRadius: '8px', border: `2px solid ${border}`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.75rem', color: labelColor }}>
                                                        {String.fromCharCode(65 + oi)}
                                                    </div>
                                                    <span style={{ color: isCorrect || (isSelected && !isCorrect) ? '#e2e8f0' : '#64748b', fontSize: '0.95rem', lineHeight: 1.5, flex: 1 }}>{opt}</span>
                                                    {isCorrect && <span style={{ fontSize: '1rem', flexShrink: 0 }}>✅</span>}
                                                    {isSelected && !isCorrect && <span style={{ fontSize: '1rem', flexShrink: 0 }}>❌</span>}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    {/* Skill tag */}
                                    {d.skill && (
                                        <div style={{ marginBottom: '12px' }}>
                                            <span style={{ background: 'rgba(249,115,22,0.12)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.25)', padding: '4px 12px', borderRadius: '99px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                                                {d.skill}
                                            </span>
                                        </div>
                                    )}

                                    {/* Explanation */}
                                    <div style={{ background: 'rgba(148,163,184,0.05)', border: '1px solid rgba(148,163,184,0.1)', borderRadius: '12px', padding: '16px', fontSize: '0.88rem', color: '#94a3b8', lineHeight: 1.75 }}>
                                        <span style={{ color: '#f97316', fontWeight: 800 }}>💡 Explanation: </span>
                                        {d.explanation}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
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
    borderTop: '4px solid #f97316',
    borderRadius: '50%',
    animation: 'spin 0.9s linear infinite',
};

export default TestReviewView;
