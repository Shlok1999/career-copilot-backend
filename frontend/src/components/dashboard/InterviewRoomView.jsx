import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { Mic, MicOff, AlertCircle, Shield, Volume2, VolumeX, Send, Loader2, Camera, Eye, Smartphone, Users, Volume1 } from 'lucide-react';
import useProctoring from '../../hooks/useProctoring';

export const InterviewRoomView = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const interviewType = location.state?.interviewType || 'personal';

    const [sessionId, setSessionId] = useState(null);
    const [status, setStatus] = useState('init'); // 'init' | 'gate' | 'ongoing' | 'loading_feedback' | 'completed'
    const [currentQuestion, setCurrentQuestion] = useState('');
    const [transcript, setTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isMuted, setIsMuted] = useState(false); // TTS read aloud mute
    const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
    const [turnCount, setTurnCount] = useState(1);
    const [violations, setViolations] = useState(0);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');
    const [feedbackData, setFeedbackData] = useState(null);
    const [proctorReady, setProctorReady] = useState(false);

    const recognitionRef = useRef(null);
    const timerIntervalRef = useRef(null);

    // ─── Proctoring Hook ───────────────────────────────────────────────
    const handleProctorViolation = useCallback(async (violation) => {
        setViolations(prev => {
            const next = prev + 1;
            if (next >= 3) {
                alert('❌ 3 proctoring violations detected. Auto-submitting interview session for evaluation.');
                handleConclude();
            } else {
                const labels = {
                    phone_detected: '📱 Mobile phone detected in camera',
                    multiple_persons: '👥 Multiple persons detected',
                    audio_anomaly: '🔊 External audio/voice detected'
                };
                alert(`⚠️ Warning: ${labels[violation.type] || 'Proctoring violation'} (${next}/3). Please ensure you are alone with no devices.`);
            }
            return next;
        });

        // Report to backend
        if (sessionId) {
            try {
                const token = localStorage.getItem('token');
                const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                await fetch(`${API_URL}/api/interview/violation`, {
                    method: 'POST',
                    headers: {
                        'Authorization': `Bearer ${token}`,
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        sessionId,
                        violationType: violation.type,
                        confidence: violation.confidence
                    })
                });
            } catch (err) {
                console.error('Failed to log proctoring violation:', err);
            }
        }
    }, [sessionId]);

    const {
        videoRef: proctorVideoRef,
        cameraStream,
        isModelLoading: proctorModelsLoading,
        modelError: proctorModelError,
        cameraReady,
        latestAlert: proctorAlert,
        initCamera,
        loadModels,
        startProctoring,
        stopProctoring,
        stopCamera
    } = useProctoring({ onViolation: handleProctorViolation });

    // Video ref callback to attach stream dynamically
    const handleVideoRef = useCallback((node) => {
        if (node && cameraStream && node.srcObject !== cameraStream) {
            node.srcObject = cameraStream;
        }
        proctorVideoRef.current = node;
    }, [cameraStream, proctorVideoRef]);

    // Initialize camera + models on mount
    useEffect(() => {
        let cancelled = false;
        const init = async () => {
            const camOk = await initCamera();
            const modelsOk = await loadModels();
            if (!cancelled && camOk && modelsOk) {
                setProctorReady(true);
            }
        };
        init();
        return () => { cancelled = true; };
    }, [initCamera, loadModels]);

    // TTS voice synthesis function
    const speakText = useCallback((text) => {
        if (isMuted || !('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel(); // Stop any ongoing synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }, [isMuted]);

    // Initial setup for Web Speech recognition
    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const rec = new SpeechRecognition();
            rec.continuous = true;
            rec.interimResults = true;
            rec.lang = 'en-US';

            rec.onresult = (e) => {
                let finalTranscript = '';
                for (let i = e.resultIndex; i < e.results.length; ++i) {
                    if (e.results[i].isFinal) {
                        finalTranscript += e.results[i][0].transcript + ' ';
                    }
                }
                if (finalTranscript) {
                    setTranscript(prev => (prev + ' ' + finalTranscript).trim());
                }
            };

            rec.onerror = (e) => {
                console.error('Speech recognition error:', e.error);
                if (e.error === 'not-allowed') {
                    setErrorMsg('Microphone access denied. Please allow microphone permission.');
                    setIsListening(false);
                }
            };

            rec.onend = () => {
                setIsListening(false);
            };

            recognitionRef.current = rec;
        } else {
            console.warn('Web Speech API is not supported in this browser.');
        }

        return () => {
            if (recognitionRef.current) {
                recognitionRef.current.abort();
            }
            window.speechSynthesis.cancel();
        };
    }, []);

    // Fullscreen and Tab Violation Listeners
    useEffect(() => {
        if (status !== 'ongoing') return;

        // Start proctoring detection loops when interview goes live
        startProctoring();

        const onFSChange = () => setIsFullScreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', onFSChange);

        const handleVisibilityChange = async () => {
            if (document.hidden) {
                setViolations(prev => {
                    const next = prev + 1;
                    if (next >= 3) {
                        alert('❌ 3 violations detected. Auto-submitting interview session for evaluation.');
                        handleConclude();
                    } else {
                        alert(`⚠️ Warning: Tab switching detected (${next}/3). Please remain focused.`);
                    }
                    return next;
                });

                // Report tab-switch violation to backend
                if (sessionId) {
                    try {
                        const token = localStorage.getItem('token');
                        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
                        await fetch(`${API_URL}/api/interview/violation`, {
                            method: 'POST',
                            headers: {
                                'Authorization': `Bearer ${token}`,
                                'Content-Type': 'application/json'
                            },
                            body: JSON.stringify({ sessionId, violationType: 'tab_switch' })
                        });
                    } catch (err) {
                        console.error('Failed to log violation:', err);
                    }
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);

        // Timer Interval
        timerIntervalRef.current = setInterval(() => {
            setTimeLeft(prev => {
                if (prev <= 1) {
                    clearInterval(timerIntervalRef.current);
                    alert("⏰ Time's up! Concluding your interview.");
                    handleConclude();
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => {
            document.removeEventListener('fullscreenchange', onFSChange);
            document.removeEventListener('visibilitychange', handleVisibilityChange);
            if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
            stopProctoring();
        };
    }, [status, sessionId, startProctoring, stopProctoring]);

    // Handle initial gate entry and fullscreen request
    const handleStartInterview = async () => {
        try {
            setStatus('loading_start');
            const token = localStorage.getItem('token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/interview/start`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ interviewType })
            });
            const data = await res.json();
            if (res.ok) {
                setSessionId(data.sessionId);
                setCurrentQuestion(data.question);
                setStatus('ongoing');
                // Auto enter fullscreen
                try {
                    await document.documentElement.requestFullscreen();
                    setIsFullScreen(true);
                } catch (e) {
                    console.warn('Could not automatically enter fullscreen:', e);
                }
                setTimeout(() => speakText(data.question), 600);
            } else {
                alert(data.message || 'Failed to start interview.');
                navigate('/dashboard/interviews');
            }
        } catch (err) {
            console.error(err);
            alert('Failed to start interview. Make sure you have uploaded a resume.');
            navigate('/dashboard/interviews');
        }
    };

    // Submit Turn & fetch next question
    const handleNextTurn = async () => {
        if (!transcript.trim()) {
            alert('Please speak or type your answer before submitting.');
            return;
        }

        stopListening();
        setStatus('loading_turn');

        try {
            const token = localStorage.getItem('token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/interview/turn`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ sessionId, answer: transcript })
            });
            const data = await res.json();

            if (res.ok) {
                if (data.isFinished) {
                    // Reached end of turn count
                    setFeedbackData(data.feedback);
                    setStatus('completed');
                    stopCamera();
                    if (document.fullscreenElement) document.exitFullscreen();
                } else {
                    setCurrentQuestion(data.question);
                    setTranscript('');
                    setTurnCount(prev => prev + 1);
                    setStatus('ongoing');
                    setTimeout(() => speakText(data.question), 400);
                }
            } else {
                alert(data.message || 'Error sending answer.');
                setStatus('ongoing');
            }
        } catch (err) {
            console.error(err);
            alert('Network error. Please try again.');
            setStatus('ongoing');
        }
    };

    // Complete session manually (e.g. End Interview button or timer timeout)
    const handleConclude = async () => {
        stopListening();
        setStatus('loading_feedback');
        if (document.fullscreenElement) document.exitFullscreen();

        try {
            const token = localStorage.getItem('token');
            const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';
            const res = await fetch(`${API_URL}/api/interview/conclude`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ sessionId })
            });
            const data = await res.json();
            if (res.ok) {
                setFeedbackData(data.feedback);
                setStatus('completed');
                stopCamera();
            } else {
                alert(data.message || 'Failed to generate feedback.');
                navigate('/dashboard/assessments');
            }
        } catch (err) {
            console.error(err);
            alert('Failed to generate interview feedback.');
            navigate('/dashboard/assessments');
        }
    };

    // Toggle speech recognition listening state
    const toggleListening = () => {
        if (!recognitionRef.current) {
            alert('Speech recognition is not supported in this browser. Please type your responses in the text area below.');
            return;
        }

        if (isListening) {
            stopListening();
        } else {
            startListening();
        }
    };

    const startListening = () => {
        if (recognitionRef.current && !isListening) {
            try {
                recognitionRef.current.start();
                setIsListening(true);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const stopListening = () => {
        if (recognitionRef.current && isListening) {
            try {
                recognitionRef.current.stop();
                setIsListening(false);
            } catch (err) {
                console.error(err);
            }
        }
    };

    // Format minutes/seconds for display
    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    // ─────────────────────────────────────────────────────────────────────────
    // 1. GATE / SECURITY PREVIEW PAGE
    // ─────────────────────────────────────────────────────────────────────────
    if (status === 'init' || status === 'gate' || status === 'loading_start') {
        const canStart = proctorReady && cameraReady && status !== 'loading_start';
        return (
            <div style={styles.fullscreenBg}>
                <div style={styles.gateCard}>
                    <div style={styles.shieldIconWrapper}>
                        <Shield style={styles.shieldIcon} />
                    </div>
                    <h1 style={styles.gateTitle}>AI Live Interview Session</h1>
                    <p style={styles.gateSubtitle}>
                        You are entering a <strong>5-minute, proctored virtual live interview session</strong>.
                        The AI will conduct an active technical mock interview based on your resume, target role, and identified skill gaps.
                    </p>

                    {/* Webcam Preview */}
                    <div style={styles.gateWebcamWrapper}>
                        <video
                            ref={handleVideoRef}
                            autoPlay
                            playsInline
                            muted
                            style={styles.gateWebcamVideo}
                        />
                        <div style={styles.gateWebcamOverlay}>
                            {!cameraReady && !proctorModelError && (
                                <div style={styles.gateWebcamStatus}>
                                    <Loader2 className="animate-spin" size={20} style={{ color: '#bf4624' }} />
                                    <span>Requesting camera access...</span>
                                </div>
                            )}
                            {cameraReady && proctorModelsLoading && (
                                <div style={styles.gateWebcamStatus}>
                                    <Loader2 className="animate-spin" size={20} style={{ color: '#bf4624' }} />
                                    <span>Loading proctoring models...</span>
                                </div>
                            )}
                            {cameraReady && !proctorModelsLoading && (
                                <div style={{ ...styles.gateWebcamStatus, color: '#166534' }}>
                                    <Eye size={18} />
                                    <span>Camera & Proctoring Ready</span>
                                </div>
                            )}
                            {proctorModelError && (
                                <div style={{ ...styles.gateWebcamStatus, color: '#991b1b' }}>
                                    <AlertCircle size={18} />
                                    <span>{proctorModelError}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div style={styles.rulesList}>
                        <div style={styles.ruleItem}>
                            <span style={styles.ruleBullet}>•</span>
                            <span><strong>Full-Screen Required:</strong> Exiting full-screen or switching tabs triggers a security violation. At 3 violations, the session auto-submits.</span>
                        </div>
                        <div style={styles.ruleItem}>
                            <span style={styles.ruleBullet}>•</span>
                            <span><strong>📷 Video Proctoring:</strong> Your camera must remain on. Mobile phones and unauthorized persons in the frame will be flagged as violations.</span>
                        </div>
                        <div style={styles.ruleItem}>
                            <span style={styles.ruleBullet}>•</span>
                            <span><strong>🔊 Audio Monitoring:</strong> External voices or sustained background noise will be detected and flagged.</span>
                        </div>
                        <div style={styles.ruleItem}>
                            <span style={styles.ruleBullet}>•</span>
                            <span><strong>Voice Input:</strong> You will listen to the interviewer and speak your answers. Real-time STT transcribes your voice.</span>
                        </div>
                        <div style={styles.ruleItem}>
                            <span style={styles.ruleBullet}>•</span>
                            <span><strong>Strict 5-Min Timer:</strong> Focus on crisp, complete technical descriptions.</span>
                        </div>
                    </div>

                    <button 
                        onClick={handleStartInterview} 
                        disabled={!canStart}
                        style={{
                            ...styles.primaryBtn,
                            opacity: canStart ? 1 : 0.6,
                            cursor: canStart ? 'pointer' : 'not-allowed'
                        }}
                    >
                        {status === 'loading_start' ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" style={{ marginRight: '8px' }} />
                                Calibrating AI Interviewer...
                            </>
                        ) : !proctorReady ? (
                            <>
                                <Loader2 className="w-5 h-5 animate-spin" style={{ marginRight: '8px' }} />
                                Initializing Proctoring...
                            </>
                        ) : (
                            '🖥️ Enter Fullscreen & Start Live Interview'
                        )}
                    </button>
                    
                    <button 
                        onClick={() => navigate('/dashboard/assessments')}
                        style={styles.backBtn}
                    >
                        Cancel & Return
                    </button>
                </div>
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 2. LOADING STRUCTURED EVALUATION FEEDBACK
    // ─────────────────────────────────────────────────────────────────────────
    if (status === 'loading_feedback') {
        return (
            <div style={styles.fullscreenBg}>
                <div style={{ textAlign: 'center' }}>
                    <div style={styles.editorialSpinner} />
                    <h2 style={{ fontSize: '1.5rem', fontWeight: 800, marginTop: '24px', color: '#111110', fontFamily: 'var(--font-heading)' }}>
                        Evaluating Performance...
                    </h2>
                    <p style={{ color: '#6b6a67', marginTop: '12px', fontSize: '0.95rem', maxWidth: '380px', margin: '12px auto 0' }}>
                        Our AI evaluator is grading your technical depth, communication clarity, and providing actionable feedback breakdown.
                    </p>
                </div>
                <style>{`
                    @keyframes spin { to { transform: rotate(360deg); } }
                `}</style>
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 3. INTERVIEW REVIEW FEEDBACK REPORT VIEW
    // ─────────────────────────────────────────────────────────────────────────
    if (status === 'completed' && feedbackData) {
        return (
            <div style={styles.completedBg}>
                <div style={styles.feedbackContainer}>
                    <div style={styles.feedbackHeader}>
                        <div>
                            <span style={styles.badge}>INTERVIEW COMPLETED</span>
                            <h1 style={styles.feedbackTitle}>Feedback Analysis</h1>
                        </div>
                        <div style={styles.scoreBadgeWrapper}>
                            <div style={styles.scoreBadgeNum}>{feedbackData.score}%</div>
                            <div style={styles.scoreBadgeText}>AI Score</div>
                        </div>
                    </div>

                    <div style={styles.feedbackBody}>
                        <div style={styles.summaryCard}>
                            <h3 style={styles.sectionSub}>Executive Summary</h3>
                            <p style={styles.summaryText}>{feedbackData.summary}</p>
                        </div>

                        <div style={styles.rowGrid}>
                            <div style={styles.colCard}>
                                <h3 style={{ ...styles.sectionSub, color: '#166534' }}>Key Strengths</h3>
                                <ul style={styles.pointsList}>
                                    {feedbackData.strengths?.map((str, i) => (
                                        <li key={i} style={styles.strengthItem}>✅ {str}</li>
                                    ))}
                                </ul>
                            </div>
                            <div style={styles.colCard}>
                                <h3 style={{ ...styles.sectionSub, color: '#991b1b' }}>Areas for Improvement</h3>
                                <ul style={styles.pointsList}>
                                    {feedbackData.weaknesses?.map((weak, i) => (
                                        <li key={i} style={styles.weaknessItem}>⚠️ {weak}</li>
                                    ))}
                                </ul>
                            </div>
                        </div>

                        <h3 style={styles.sectionHeader}>Detailed Question-by-Question Breakdown</h3>
                        <div style={styles.breakdownList}>
                            {feedbackData.questionBreakdown?.map((q, i) => (
                                <div key={i} style={styles.breakdownItem}>
                                    <div style={styles.qHeader}>
                                        <div style={styles.qNum}>QUESTION {i + 1}</div>
                                        <div style={{ ...styles.qScore, color: q.score >= 80 ? '#166534' : q.score >= 50 ? '#b45309' : '#991b1b' }}>
                                            Grade: {q.score}%
                                        </div>
                                    </div>
                                    <div style={styles.qQuestion}><strong>Interviewer:</strong> "{q.question}"</div>
                                    <div style={styles.qAnswer}><strong>Your Answer:</strong> "{q.answer || '[No voice answer recorded]'}"</div>
                                    <div style={styles.qFeedback}>💡 <strong>AI Analysis:</strong> {q.feedback}</div>
                                </div>
                            ))}
                        </div>

                        <button 
                            onClick={() => navigate('/dashboard/interviews')}
                            style={{ ...styles.primaryBtn, width: '100%', marginTop: '32px' }}
                        >
                            Complete & View AI Interviews Hub
                        </button>
                    </div>
                </div>
            </div>
        );
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 4. LIVE ONGOING INTERVIEW SCREEN
    // ─────────────────────────────────────────────────────────────────────────
    return (
        <div style={styles.interviewArenaBg}>
            {/* Proctor violation toast overlay */}
            {proctorAlert && (
                <div style={styles.violationToast}>
                    <div style={styles.violationToastInner}>
                        {proctorAlert.type === 'phone_detected' && <Smartphone size={20} />}
                        {proctorAlert.type === 'multiple_persons' && <Users size={20} />}
                        {proctorAlert.type === 'audio_anomaly' && <Volume1 size={20} />}
                        <span>
                            {proctorAlert.type === 'phone_detected' && '📱 Mobile phone detected in camera'}
                            {proctorAlert.type === 'multiple_persons' && '👥 Multiple persons detected'}
                            {proctorAlert.type === 'audio_anomaly' && '🔊 External audio detected'}
                        </span>
                    </div>
                </div>
            )}

            {/* Topbar proctor state header */}
            <div style={styles.arenaHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <Shield style={{ color: '#bf4624', width: '22px', height: '22px' }} />
                    <div>
                        <span style={styles.arenaProctorTag}>AI PROCTORED ACTIVE</span>
                        <div style={styles.arenaViolations}>Violations: {violations}/3</div>
                    </div>
                    <div style={styles.cameraStatusDot}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: cameraReady ? '#16a34a' : '#ef4444' }} />
                        <span style={{ fontSize: '0.72rem', color: '#6b6a67', fontWeight: 600 }}>
                            {cameraReady ? 'Camera Active' : 'Camera Off'}
                        </span>
                    </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                    <div style={styles.turnIndicator}>TURN {turnCount} / 5</div>
                    <div style={styles.countdownTimer}>{formatTime(timeLeft)}</div>
                </div>
            </div>

            <div style={styles.arenaMain}>
                {/* AI Interviewer Character Panel */}
                <div style={styles.interviewerPanel}>
                    <div style={styles.avatarCircle}>
                        <div style={{ ...styles.avatarRing, animation: isListening ? 'pulse 2s infinite' : 'none' }} />
                        <span style={{ fontSize: '2.5rem' }}>🤖</span>
                    </div>
                    <div style={styles.avatarName}>SlashCareers AI Interviewer</div>
                    <div style={styles.avatarRole}>Technical Assessor</div>

                    <div style={styles.speechBox}>
                        <div style={styles.speechBoxQuote}>“</div>
                        {status === 'loading_turn' ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: '#bf4624' }}>
                                <Loader2 className="animate-spin" size={32} />
                                <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Analyzing and preparing next question...</span>
                            </div>
                        ) : (
                            <p style={styles.speechBoxText}>{currentQuestion}</p>
                        )}
                    </div>

                    <button 
                        onClick={() => speakText(currentQuestion)}
                        style={styles.listenAgainBtn}
                        title="Listen to the question again"
                    >
                        <Volume2 size={16} /> Listen to Question
                    </button>
                </div>

                {/* Candidate Response Capture Panel */}
                <div style={styles.responsePanel}>
                    <h3 style={styles.responseTitle}>Your Response</h3>
                    
                    <textarea 
                        value={transcript}
                        onChange={(e) => setTranscript(e.target.value)}
                        placeholder="Your transcribed speech will appear here. You can also edit it or type if the mic is not supported..."
                        style={styles.responseTextArea}
                    />

                    {/* Microphone controls & Visualizer */}
                    <div style={styles.voiceControlBar}>
                        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                            <button 
                                onClick={toggleListening}
                                style={{
                                    ...styles.micToggleBtn,
                                    background: isListening ? '#ef4444' : '#bf4624',
                                    boxShadow: isListening ? '0 4px 16px rgba(239,68,68,0.3)' : '0 4px 16px rgba(191,70,36,0.3)'
                                }}
                            >
                                {isListening ? <MicOff size={22} color="#fff" /> : <Mic size={22} color="#fff" />}
                            </button>
                            <div>
                                <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                                    {isListening ? 'Microphone Active' : 'Microphone Inactive'}
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#6b6a67' }}>
                                    {isListening ? 'Speak now. The engine is transcribing...' : 'Click the mic button to start speaking.'}
                                </div>
                            </div>
                        </div>

                        <button 
                            onClick={handleNextTurn}
                            disabled={!transcript.trim() || status === 'loading_turn'}
                            style={{
                                ...styles.submitTurnBtn,
                                opacity: transcript.trim() && status !== 'loading_turn' ? 1 : 0.6,
                                cursor: transcript.trim() && status !== 'loading_turn' ? 'pointer' : 'not-allowed'
                            }}
                        >
                            {status === 'loading_turn' ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                            {status === 'loading_turn' ? ' Submitting...' : ' Submit Answer'}
                        </button>
                    </div>

                    {/* Quick helper controls */}
                    <div style={styles.footerOptions}>
                        <button 
                            onClick={handleConclude}
                            style={styles.concludeEarlyBtn}
                        >
                            End Interview & Get Gradings Early
                        </button>
                    </div>
                </div>
            </div>

            {/* Floating PiP Webcam Preview */}
            <div style={styles.pipWebcam}>
                <video
                    ref={handleVideoRef}
                    autoPlay
                    playsInline
                    muted
                    style={styles.pipVideo}
                />
                <div style={styles.pipLabel}>
                    <div style={{ width: 6, height: 6, borderRadius: '50%', background: cameraReady ? '#16a34a' : '#ef4444', animation: 'pulse 2s infinite' }} />
                    <span>PROCTORED</span>
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 0.8; }
                    50% { transform: scale(1.15); opacity: 0.3; }
                    100% { transform: scale(1); opacity: 0.8; }
                }
                @keyframes slideInToast {
                    from { transform: translateX(100%); opacity: 0; }
                    to { transform: translateX(0); opacity: 1; }
                }
            `}</style>
        </div>
    );
};

const styles = {
    fullscreenBg: {
        minHeight: '100vh',
        background: '#f2ede4',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Inter', sans-serif",
        padding: '24px',
        boxSizing: 'border-box'
    },
    gateCard: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '24px',
        padding: '48px 40px',
        maxWidth: '600px',
        width: '100%',
        textAlign: 'center',
        boxShadow: '0 8px 30px rgba(0,0,0,0.02)'
    },
    shieldIconWrapper: {
        width: '64px',
        height: '64px',
        background: 'rgba(191,70,36,0.1)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 24px',
        color: '#bf4624'
    },
    shieldIcon: {
        width: '32px',
        height: '32px'
    },
    gateTitle: {
        fontSize: '2rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        color: '#111110',
        marginBottom: '12px'
    },
    gateSubtitle: {
        fontSize: '1rem',
        color: '#6b6a67',
        lineHeight: 1.6,
        marginBottom: '32px'
    },
    rulesList: {
        textAlign: 'left',
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '32px',
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
    },
    ruleItem: {
        display: 'flex',
        gap: '12px',
        fontSize: '0.92rem',
        lineHeight: 1.5,
        color: '#111110'
    },
    ruleBullet: {
        color: '#bf4624',
        fontWeight: 'bold'
    },
    primaryBtn: {
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#bf4624',
        color: '#fff',
        padding: '16px 32px',
        borderRadius: '12px',
        fontWeight: 700,
        fontSize: '1rem',
        cursor: 'pointer',
        width: '100%',
        boxShadow: '0 4px 12px rgba(191,70,36,0.2)',
        transition: 'background 0.2s'
    },
    backBtn: {
        border: 'none',
        background: 'none',
        color: '#6b6a67',
        marginTop: '16px',
        fontWeight: 600,
        cursor: 'pointer',
        fontSize: '0.95rem'
    },
    editorialSpinner: {
        width: '56px',
        height: '56px',
        border: '3px solid #e0d9cf',
        borderTop: '3px solid #bf4624',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        margin: '0 auto'
    },
    // Feedback views
    completedBg: {
        minHeight: '100vh',
        background: '#f2ede4',
        padding: '40px 24px',
        boxSizing: 'border-box',
        fontFamily: "'Inter', sans-serif"
    },
    feedbackContainer: {
        maxWidth: '900px',
        margin: '0 auto',
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '24px',
        padding: '40px',
        boxShadow: '0 8px 32px rgba(0,0,0,0.02)'
    },
    feedbackHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        borderBottom: '1px solid #e0d9cf',
        paddingBottom: '28px',
        marginBottom: '32px'
    },
    badge: {
        background: 'rgba(191,70,36,0.1)',
        color: '#bf4624',
        padding: '4px 12px',
        borderRadius: '20px',
        fontSize: '0.75rem',
        fontWeight: 800,
        letterSpacing: '0.06em'
    },
    feedbackTitle: {
        fontSize: '2rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        color: '#111110',
        marginTop: '8px'
    },
    scoreBadgeWrapper: {
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '16px 24px',
        textAlign: 'center'
    },
    scoreBadgeNum: {
        fontSize: '2.5rem',
        fontWeight: 900,
        color: '#bf4624',
        lineHeight: 1
    },
    scoreBadgeText: {
        fontSize: '0.78rem',
        color: '#6b6a67',
        fontWeight: 600,
        marginTop: '4px',
        textTransform: 'uppercase'
    },
    summaryCard: {
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '24px',
        marginBottom: '28px'
    },
    sectionSub: {
        fontSize: '1.1rem',
        fontWeight: 700,
        fontFamily: "'Space Grotesk', sans-serif",
        marginBottom: '12px'
    },
    summaryText: {
        fontSize: '0.98rem',
        lineHeight: 1.6,
        color: '#111110'
    },
    rowGrid: {
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '20px',
        marginBottom: '36px'
    },
    colCard: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '24px'
    },
    pointsList: {
        listStyle: 'none',
        padding: 0,
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    strengthItem: {
        fontSize: '0.92rem',
        color: '#166534',
        lineHeight: 1.5
    },
    weaknessItem: {
        fontSize: '0.92rem',
        color: '#991b1b',
        lineHeight: 1.5
    },
    sectionHeader: {
        fontSize: '1.4rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        borderBottom: '1px solid #e0d9cf',
        paddingBottom: '12px',
        marginBottom: '20px'
    },
    breakdownList: {
        display: 'flex',
        flexDirection: 'column',
        gap: '16px'
    },
    breakdownItem: {
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '12px'
    },
    qHeader: {
        display: 'flex',
        justifyContent: 'space-between',
        borderBottom: '1px solid rgba(0,0,0,0.05)',
        paddingBottom: '8px'
    },
    qNum: {
        fontSize: '0.78rem',
        color: '#6b6a67',
        fontWeight: 700
    },
    qScore: {
        fontSize: '0.85rem',
        fontWeight: 700
    },
    qQuestion: {
        fontSize: '0.92rem',
        lineHeight: 1.5,
        color: '#111110'
    },
    qAnswer: {
        fontSize: '0.92rem',
        lineHeight: 1.5,
        color: '#6b6a67',
        fontStyle: 'italic',
        background: '#fff',
        padding: '12px',
        borderRadius: '8px',
        border: '1px solid #e0d9cf'
    },
    qFeedback: {
        fontSize: '0.92rem',
        lineHeight: 1.5,
        color: '#bf4624'
    },

    // Interview arena styles
    interviewArenaBg: {
        minHeight: '100vh',
        background: '#f2ede4',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Inter', sans-serif"
    },
    arenaHeader: {
        background: '#fffcf8',
        borderBottom: '1px solid #e0d9cf',
        padding: '16px 32px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
    },
    arenaProctorTag: {
        background: 'rgba(191,70,36,0.1)',
        color: '#bf4624',
        padding: '3px 8px',
        borderRadius: '4px',
        fontSize: '0.68rem',
        fontWeight: 800,
        letterSpacing: '0.08em'
    },
    arenaViolations: {
        fontSize: '0.78rem',
        color: '#6b6a67',
        fontWeight: 600,
        marginTop: '2px'
    },
    turnIndicator: {
        fontSize: '0.92rem',
        fontWeight: 700,
        color: '#111110'
    },
    countdownTimer: {
        fontSize: '1.1rem',
        fontWeight: 800,
        color: '#bf4624',
        fontFamily: 'monospace'
    },
    arenaMain: {
        flex: 1,
        display: 'grid',
        gridTemplateColumns: '1fr 1.2fr',
        padding: '32px',
        gap: '32px',
        boxSizing: 'border-box'
    },
    interviewerPanel: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '24px',
        padding: '40px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        textAlign: 'center'
    },
    avatarCircle: {
        width: '96px',
        height: '96px',
        background: '#fcfaf7',
        border: '2px solid #e0d9cf',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        marginBottom: '16px'
    },
    avatarRing: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: '50%',
        border: '2px solid #bf4624',
        opacity: 0
    },
    avatarName: {
        fontSize: '1.25rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif"
    },
    avatarRole: {
        fontSize: '0.85rem',
        color: '#6b6a67',
        marginBottom: '32px'
    },
    speechBox: {
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        padding: '24px',
        position: 'relative',
        width: '100%',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center'
    },
    speechBoxQuote: {
        position: 'absolute',
        top: '-16px',
        left: '20px',
        fontSize: '4rem',
        color: 'rgba(191,70,36,0.1)',
        fontFamily: 'Georgia, serif',
        lineHeight: 1
    },
    speechBoxText: {
        fontSize: '1.05rem',
        lineHeight: 1.6,
        color: '#111110',
        zIndex: 1
    },
    listenAgainBtn: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        marginTop: '20px',
        padding: '8px 16px',
        borderRadius: '8px',
        border: '1px solid #e0d9cf',
        fontSize: '0.85rem',
        fontWeight: 600,
        color: '#6b6a67',
        cursor: 'pointer'
    },
    responsePanel: {
        background: '#fffcf8',
        border: '1px solid #e0d9cf',
        borderRadius: '24px',
        padding: '40px',
        display: 'flex',
        flexDirection: 'column'
    },
    responseTitle: {
        fontSize: '1.25rem',
        fontWeight: 800,
        fontFamily: "'Space Grotesk', sans-serif",
        marginBottom: '20px'
    },
    responseTextArea: {
        flex: 1,
        width: '100%',
        padding: '20px',
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        fontSize: '1rem',
        color: '#111110',
        fontFamily: "'Inter', sans-serif",
        lineHeight: 1.6,
        resize: 'none',
        outline: 'none',
        marginBottom: '24px'
    },
    voiceControlBar: {
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '20px',
        background: '#fcfaf7',
        border: '1px solid #e0d9cf',
        borderRadius: '16px',
        marginBottom: '20px'
    },
    micToggleBtn: {
        width: '48px',
        height: '48px',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: 'pointer',
        border: 'none',
        transition: 'all 0.2s'
    },
    submitTurnBtn: {
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        background: '#bf4624',
        color: '#fff',
        padding: '12px 24px',
        borderRadius: '10px',
        fontWeight: 700,
        fontSize: '0.92rem',
        border: 'none',
        boxShadow: '0 2px 8px rgba(191,70,36,0.15)'
    },
    footerOptions: {
        display: 'flex',
        justifyContent: 'center'
    },
    concludeEarlyBtn: {
        fontSize: '0.85rem',
        color: '#6b6a67',
        fontWeight: 600,
        cursor: 'pointer',
        borderBottom: '1px dashed #6b6a67',
        paddingBottom: '2px'
    },

    // ─── Proctoring Gate Styles ─────────────────────────────────────────
    gateWebcamWrapper: {
        position: 'relative',
        width: '100%',
        maxWidth: '360px',
        margin: '0 auto 28px',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '2px solid #e0d9cf',
        background: '#111110',
        aspectRatio: '4/3'
    },
    gateWebcamVideo: {
        width: '100%',
        height: '100%',
        objectFit: 'cover',
        display: 'block',
        transform: 'scaleX(-1)' // mirror for user
    },
    gateWebcamOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: '12px',
        background: 'linear-gradient(transparent, rgba(0,0,0,0.7))'
    },
    gateWebcamStatus: {
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        color: '#fff',
        fontSize: '0.82rem',
        fontWeight: 600
    },

    // ─── Proctoring Live Interview Styles ───────────────────────────────
    cameraStatusDot: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        marginLeft: '12px',
        padding: '4px 10px',
        background: 'rgba(0,0,0,0.03)',
        borderRadius: '20px'
    },
    violationToast: {
        position: 'fixed',
        top: '80px',
        right: '24px',
        zIndex: 9999,
        animation: 'slideInToast 0.3s ease-out'
    },
    violationToastInner: {
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: '#991b1b',
        color: '#fff',
        padding: '14px 20px',
        borderRadius: '12px',
        fontSize: '0.9rem',
        fontWeight: 700,
        boxShadow: '0 8px 32px rgba(153,27,27,0.3)',
        maxWidth: '360px'
    },
    pipWebcam: {
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        width: '200px',
        borderRadius: '16px',
        overflow: 'hidden',
        border: '2px solid #e0d9cf',
        boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
        zIndex: 100,
        background: '#111'
    },
    pipVideo: {
        width: '100%',
        height: '150px',
        objectFit: 'cover',
        display: 'block',
        transform: 'scaleX(-1)'
    },
    pipLabel: {
        display: 'flex',
        alignItems: 'center',
        gap: '6px',
        padding: '6px 10px',
        background: 'rgba(0,0,0,0.85)',
        color: '#fff',
        fontSize: '0.65rem',
        fontWeight: 800,
        letterSpacing: '0.1em',
        textTransform: 'uppercase'
    }
};
