import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const TestTakingView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const [questions, setQuestions] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [answers, setAnswers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingMsg, setLoadingMsg] = useState('Generating your personalized assessment...');
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [tabViolations, setTabViolations] = useState(0);
    const [testCompleted, setTestCompleted] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [expandedQ, setExpandedQ] = useState(null);

    useEffect(() => {
        const msgs = [
            'Generating your personalized assessment...',
            'Analyzing your skill profile...',
            'Calibrating question difficulty...',
            'Preparing 30 questions...',
        ];
        let i = 0;
        const interval = setInterval(() => {
            i = (i + 1) % msgs.length;
            setLoadingMsg(msgs[i]);
        }, 2000);

        const fetchQuestions = async () => {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                const res = await fetch(`${API_URL}/api/tests/${id}/start`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                const data = await res.json();
                if (res.ok) {
                    setQuestions(data.questions);
                    setAnswers(new Array(data.questions.length).fill(null));
                } else {
                    alert(data.message || 'Failed to load test.');
                    navigate('/dashboard/assessments');
                }
            } catch (err) {
                console.error('Failed to load questions', err);
                alert('Network error. Please try again.');
                navigate('/dashboard/assessments');
            } finally {
                clearInterval(interval);
                setLoading(false);
            }
        };

        fetchQuestions();
        return () => clearInterval(interval);
    }, [id, navigate]);

    // Tab Switch Detection
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (document.hidden && !testCompleted) {
                setTabViolations(prev => {
                    const next = prev + 1;
                    if (next >= 3) {
                        alert('❌ 3 tab switches detected. The test is being auto-submitted.');
                        handleSubmit();
                    } else {
                        alert(`⚠️ Warning: Tab switching detected (${next}/3). At 3 violations, your test will be auto-submitted.`);
                    }
                    return next;
                });
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [testCompleted]);

    // Fullscreen change listener
    useEffect(() => {
        const onFSChange = () => setIsFullScreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', onFSChange);
        return () => document.removeEventListener('fullscreenchange', onFSChange);
    }, []);

    // Block copy / right-click
    useEffect(() => {
        const block = (e) => e.preventDefault();
        document.addEventListener('contextmenu', block);
        document.addEventListener('copy', block);
        return () => {
            document.removeEventListener('contextmenu', block);
            document.removeEventListener('copy', block);
        };
    }, []);

    const enterFullScreen = () => {
        document.documentElement.requestFullscreen().catch(err => {
            alert(`Fullscreen failed: ${err.message}`);
        });
    };

    const handleOptionSelect = (optionIdx) => {
        const updated = [...answers];
        updated[currentIdx] = optionIdx;
        setAnswers(updated);
    };

    const handleSubmit = useCallback(async () => {
        if (submitting) return;
        setSubmitting(true);
        if (document.fullscreenElement) document.exitFullscreen();
        try {
            const token = localStorage.getItem('token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/tests/${id}/submit`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    answers: questions.map((q, idx) => ({
                        questionId: q._id,
                        selectedOption: answers[idx]
                    }))
                })
            });
            const data = await res.json();
            if (res.ok) {
                setTestCompleted(data);
            } else {
                alert(data.message || 'Submission failed.');
            }
        } catch (err) {
            console.error('Submission failed', err);
            alert('Submission failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    }, [id, questions, answers, submitting]);

    // ── LOADING SCREEN ──────────────────────────────────────────────────
    if (loading) return (
        <div style={styles.page}>
            <div style={{ textAlign: 'center' }}>
                <div style={styles.spinner} />
                <p style={{ color: '#94a3b8', marginTop: '24px', fontSize: '1rem' }}>{loadingMsg}</p>
            </div>
            <style>{spinnerCSS}</style>
        </div>
    );

    // ── FULLSCREEN GATE ─────────────────────────────────────────────────
    if (!isFullScreen && !testCompleted) return (
        <div style={styles.page}>
            <div style={styles.card}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🛡️</div>
                <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '12px', color: '#f1f5f9' }}>
                    Secure Assessment
                </h2>
                <p style={{ color: '#94a3b8', maxWidth: '420px', margin: '0 auto 32px', lineHeight: 1.7, fontSize: '1rem' }}>
                    This test is proctored. You must enable <strong style={{ color: '#f97316' }}>Full-Screen Mode</strong> before you can begin. Tab-switching and copying are disabled.
                </p>
                <button onClick={enterFullScreen} style={styles.primaryBtn}>
                    🖥️ &nbsp; Enter Fullscreen & Start Test
                </button>
                <p style={{ color: '#475569', marginTop: '20px', fontSize: '0.8rem' }}>
                    30 questions • Multiple choice • Proctored
                </p>
            </div>
        </div>
    );

    // ── RESULTS SCREEN ──────────────────────────────────────────────────
    if (testCompleted) {
        const passed = testCompleted.score >= 50;
        return (
            <div style={styles.page}>
                <div style={{ maxWidth: '520px', width: '100%', padding: '20px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.05)', border: `1px solid ${passed ? 'rgba(34,197,94,0.3)' : 'rgba(249,115,22,0.3)'}`, borderRadius: '28px', padding: '48px 40px', textAlign: 'center', boxShadow: `0 0 60px ${passed ? 'rgba(34,197,94,0.08)' : 'rgba(249,115,22,0.08)'}` }}>
                        <div style={{ fontSize: '4rem', marginBottom: '8px' }}>{passed ? '🏆' : '📚'}</div>
                        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#f1f5f9', marginBottom: '6px' }}>
                            {passed ? 'Test Passed!' : 'Keep Practicing'}
                        </h1>
                        <div style={{ fontSize: '6rem', fontWeight: 900, color: passed ? '#22c55e' : '#f97316', lineHeight: 1, margin: '16px 0' }}>
                            {testCompleted.score}%
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'center', gap: '32px', marginBottom: '36px' }}>
                            <div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#22c55e' }}>{testCompleted.correctCount}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Correct</div>
                            </div>
                            <div style={{ width: '1px', background: 'rgba(255,255,255,0.08)' }} />
                            <div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#ef4444' }}>{testCompleted.totalCount - testCompleted.correctCount}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Incorrect</div>
                            </div>
                            <div style={{ width: '1px', background: 'rgba(255,255,255,0.08)' }} />
                            <div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#94a3b8' }}>{testCompleted.totalCount}</div>
                                <div style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Total</div>
                            </div>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {passed && (
                                <button
                                    onClick={() => navigate('/dashboard/interviews')}
                                    style={{ ...styles.primaryBtn, width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem', background: '#bf4624', color: '#fff', border: 'none', boxShadow: '0 4px 12px rgba(191,70,36,0.3)' }}
                                >
                                    🎙️ &nbsp; Unlock AI Live Mock Interviews
                                </button>
                            )}
                            <button
                                onClick={() => navigate(`/dashboard/assessments/review/${id}`)}
                                style={{ ...styles.primaryBtn, width: '100%', justifyContent: 'center', padding: '16px', fontSize: '1rem', background: 'rgba(255,255,255,0.1)', color: '#fff', border: 'none' }}
                            >
                                📋 &nbsp; Check Detailed Answers
                            </button>
                            <button
                                onClick={() => navigate('/dashboard/assessments')}
                                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: '#64748b', padding: '14px', borderRadius: '14px', fontWeight: 700, cursor: 'pointer', fontSize: '0.95rem' }}
                            >
                                ← Back to Assessments
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        );
    }


    // ── TEST SCREEN ──────────────────────────────────────────────────────
    const q = questions[currentIdx];
    const answeredCount = answers.filter(a => a !== null).length;
    const progress = ((currentIdx + 1) / questions.length) * 100;

    return (
        <div style={{ ...styles.page, overflow: 'hidden', justifyContent: 'flex-start' }}>
            {/* Top Bar */}
            <div style={styles.topBar}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '1.25rem' }}>🛡️</span>
                    <div>
                        <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#f1f5f9' }}>Skill Assessment</div>
                        <div style={{ fontSize: '0.72rem', color: '#475569', fontWeight: 600, letterSpacing: '0.08em' }}>
                            PROCTORED • {tabViolations}/3 VIOLATIONS
                        </div>
                    </div>
                </div>

                {/* Progress */}
                <div style={{ flex: 1, maxWidth: '300px', margin: '0 32px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                            Question {currentIdx + 1} / {questions.length}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#64748b', fontWeight: 600 }}>
                            {answeredCount} answered
                        </span>
                    </div>
                    <div style={styles.progressTrack}>
                        <div style={{ ...styles.progressBar, width: `${progress}%` }} />
                    </div>
                </div>

                <button
                    onClick={() => window.confirm('Quit? This will auto-submit your test.') && handleSubmit()}
                    style={styles.quitBtn}
                >
                    Quit Test
                </button>
            </div>

            {/* Scrollable Content Area */}
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '24px', width: '100%', boxSizing: 'border-box' }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                <div style={styles.questionCard}>
                    {/* Skill badge + Question number */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px' }}>
                        <span style={styles.skillBadge}>{q.skill}</span>
                        <span style={{ color: '#475569', fontSize: '0.85rem', fontWeight: 700, fontFamily: 'monospace' }}>
                            {currentIdx + 1} / {questions.length}
                        </span>
                    </div>

                    {/* Question Text */}
                    <p style={styles.questionText}>{q.question}</p>

                    {/* Options */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', marginBottom: '36px' }}>
                        {q.options.map((option, idx) => {
                            const isSelected = answers[currentIdx] === idx;
                            return (
                                <button
                                    key={idx}
                                    onClick={() => handleOptionSelect(idx)}
                                    style={{
                                        ...styles.optionBtn,
                                        ...(isSelected ? styles.optionSelected : {}),
                                    }}
                                    onMouseEnter={e => { if (!isSelected) Object.assign(e.currentTarget.style, styles.optionHover); }}
                                    onMouseLeave={e => { if (!isSelected) Object.assign(e.currentTarget.style, styles.optionBtn); }}
                                >
                                    <div style={{
                                        ...styles.optionBubble,
                                        ...(isSelected ? styles.optionBubbleSelected : {}),
                                    }}>
                                        {String.fromCharCode(65 + idx)}
                                    </div>
                                    <span style={{ flex: 1, textAlign: 'left', color: isSelected ? '#fff' : '#cbd5e1', fontWeight: isSelected ? 600 : 400, fontSize: '1rem', lineHeight: 1.5 }}>
                                        {option}
                                    </span>
                                    {isSelected && <span style={{ color: '#f97316', fontSize: '1.1rem' }}>✓</span>}
                                </button>
                            );
                        })}
                    </div>

                    {/* Nav */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: '24px' }}>
                        <button
                            onClick={() => setCurrentIdx(p => Math.max(0, p - 1))}
                            disabled={currentIdx === 0}
                            style={{ ...styles.navBtn, ...(currentIdx === 0 ? { opacity: 0.25, cursor: 'not-allowed' } : {}) }}
                        >
                            ← Previous
                        </button>

                        {currentIdx === questions.length - 1 ? (
                            <button
                                onClick={handleSubmit}
                                disabled={submitting}
                                style={styles.submitBtn}
                            >
                                {submitting ? '⏳ Submitting...' : '🏁 Submit Test'}
                            </button>
                        ) : (
                            <button
                                onClick={() => setCurrentIdx(p => Math.min(questions.length - 1, p + 1))}
                                style={styles.nextBtn}
                            >
                                Next →
                            </button>
                        )}
                    </div>
                </div>
            </div>
            </div>

            {/* Question Grid (mini navigator) */}
            <div style={styles.miniNav}>
                {questions.map((_, i) => (
                    <button
                        key={i}
                        onClick={() => setCurrentIdx(i)}
                        style={{
                            width: '30px',
                            height: '30px',
                            borderRadius: '6px',
                            border: 'none',
                            cursor: 'pointer',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            transition: 'all 0.15s',
                            background: i === currentIdx
                                ? '#f97316'
                                : answers[i] !== null
                                    ? 'rgba(34,197,94,0.3)'
                                    : 'rgba(255,255,255,0.05)',
                            color: i === currentIdx || answers[i] !== null ? '#fff' : '#475569',
                        }}
                    >
                        {i + 1}
                    </button>
                ))}
            </div>

            <style>{spinnerCSS}</style>
        </div>
    );
};

// ── STYLES ──────────────────────────────────────────────────────────────────
const styles = {
    page: {
        position: 'fixed',
        inset: 0,
        zIndex: 99999,
        background: 'linear-gradient(135deg, #0a0f1e 0%, #0f172a 50%, #0a0f1e 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Inter', 'Segoe UI', sans-serif",
        userSelect: 'none',
        WebkitUserSelect: 'none',
    },
    card: {
        background: 'rgba(255,255,255,0.04)',
        backdropFilter: 'blur(20px)',
        borderRadius: '24px',
        border: '1px solid rgba(255,255,255,0.08)',
        padding: '48px 40px',
        textAlign: 'center',
        width: '100%',
        boxSizing: 'border-box',
    },
    primaryBtn: {
        background: 'linear-gradient(135deg, #f97316, #ea580c)',
        color: '#fff',
        border: 'none',
        padding: '16px 40px',
        borderRadius: '14px',
        fontSize: '1rem',
        fontWeight: 700,
        cursor: 'pointer',
        boxShadow: '0 8px 24px rgba(249,115,22,0.3)',
        transition: 'transform 0.15s',
        display: 'inline-flex',
        alignItems: 'center',
    },
    topBar: {
        width: '100%',
        background: 'rgba(255,255,255,0.03)',
        borderBottom: '1px solid rgba(255,255,255,0.06)',
        backdropFilter: 'blur(10px)',
        padding: '14px 32px',
        display: 'flex',
        alignItems: 'center',
        boxSizing: 'border-box',
        flexShrink: 0,
    },
    progressTrack: {
        height: '4px',
        background: 'rgba(255,255,255,0.08)',
        borderRadius: '99px',
        overflow: 'hidden',
    },
    progressBar: {
        height: '100%',
        background: 'linear-gradient(90deg, #f97316, #fb923c)',
        borderRadius: '99px',
        transition: 'width 0.4s ease',
        boxShadow: '0 0 8px rgba(249,115,22,0.6)',
    },
    quitBtn: {
        background: 'rgba(239,68,68,0.1)',
        color: '#f87171',
        border: '1px solid rgba(239,68,68,0.2)',
        padding: '8px 18px',
        borderRadius: '10px',
        fontSize: '0.85rem',
        fontWeight: 700,
        cursor: 'pointer',
    },
    questionCard: {
        width: '100%',
        maxWidth: '780px',
        background: 'rgba(255,255,255,0.04)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '28px',
        padding: '44px 48px',
        boxSizing: 'border-box',
    },
    skillBadge: {
        background: 'rgba(249,115,22,0.15)',
        color: '#fb923c',
        border: '1px solid rgba(249,115,22,0.25)',
        padding: '6px 16px',
        borderRadius: '99px',
        fontSize: '0.75rem',
        fontWeight: 700,
        textTransform: 'uppercase',
        letterSpacing: '0.1em',
    },
    questionText: {
        color: '#f1f5f9',
        fontSize: '1.35rem',
        fontWeight: 700,
        lineHeight: 1.65,
        marginBottom: '36px',
    },
    optionBtn: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        width: '100%',
        padding: '18px 22px',
        borderRadius: '16px',
        border: '2px solid rgba(255,255,255,0.06)',
        background: 'rgba(255,255,255,0.02)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxSizing: 'border-box',
    },
    optionHover: {
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        width: '100%',
        padding: '18px 22px',
        borderRadius: '16px',
        border: '2px solid rgba(255,255,255,0.15)',
        background: 'rgba(255,255,255,0.05)',
        cursor: 'pointer',
        transition: 'all 0.2s ease',
        boxSizing: 'border-box',
    },
    optionSelected: {
        border: '2px solid #f97316',
        background: 'rgba(249,115,22,0.12)',
        boxShadow: '0 0 0 4px rgba(249,115,22,0.08)',
    },
    optionBubble: {
        width: '38px',
        height: '38px',
        minWidth: '38px',
        borderRadius: '10px',
        border: '2px solid rgba(255,255,255,0.1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: '0.85rem',
        fontWeight: 800,
        color: '#64748b',
        transition: 'all 0.2s',
    },
    optionBubbleSelected: {
        background: '#f97316',
        border: '2px solid #f97316',
        color: '#fff',
    },
    navBtn: {
        background: 'transparent',
        border: '1px solid rgba(255,255,255,0.1)',
        color: '#64748b',
        padding: '12px 24px',
        borderRadius: '12px',
        fontWeight: 700,
        cursor: 'pointer',
        fontSize: '0.95rem',
    },
    nextBtn: {
        background: '#fff',
        color: '#0f172a',
        border: 'none',
        padding: '14px 32px',
        borderRadius: '14px',
        fontWeight: 800,
        cursor: 'pointer',
        fontSize: '0.95rem',
        boxShadow: '0 4px 16px rgba(0,0,0,0.3)',
    },
    submitBtn: {
        background: 'linear-gradient(135deg, #22c55e, #16a34a)',
        color: '#fff',
        border: 'none',
        padding: '14px 36px',
        borderRadius: '14px',
        fontWeight: 800,
        cursor: 'pointer',
        fontSize: '1rem',
        boxShadow: '0 4px 20px rgba(34,197,94,0.35)',
    },
    miniNav: {
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6px',
        justifyContent: 'center',
        padding: '16px 32px',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        width: '100%',
        boxSizing: 'border-box',
        maxWidth: '780px',
    },
    spinner: {
        width: '48px',
        height: '48px',
        border: '4px solid rgba(255,255,255,0.08)',
        borderTop: '4px solid #f97316',
        borderRadius: '50%',
        margin: '0 auto',
        animation: 'spin 0.9s linear infinite',
    },
};

const spinnerCSS = `
    @keyframes spin { to { transform: rotate(360deg); } }
    * { -webkit-user-select: none; user-select: none; }
    button { pointer-events: all !important; }
`;

export default TestTakingView;
