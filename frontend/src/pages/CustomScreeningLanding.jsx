import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { FileText, CheckCircle, Sparkles, ShieldCheck, AlertTriangle, User, Mail, Upload, Mic, MicOff, Volume2, VolumeX, Send, Loader2 } from 'lucide-react';
import useProctoring from '../hooks/useProctoring';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

const inputStyle = {
    width: '100%',
    padding: '13px 16px 13px 42px',
    borderRadius: '12px',
    border: '1.5px solid #e0d9cf',
    background: '#faf8f5',
    fontSize: '0.95rem',
    boxSizing: 'border-box',
    outline: 'none',
    fontFamily: "'Inter', sans-serif",
    color: '#1e1e10',
    transition: 'border-color 0.2s ease'
};

const labelStyle = {
    display: 'block',
    fontSize: '0.78rem',
    fontWeight: 700,
    color: '#4a4947',
    marginBottom: '6px',
    textTransform: 'uppercase',
    letterSpacing: '0.06em'
};

const CustomScreeningLanding = () => {
    const { screeningUrlId } = useParams();

    // Job data
    const [job, setJob] = useState(null);
    const [loadingJob, setLoadingJob] = useState(true);
    const [jobError, setJobError] = useState('');

    // Form state
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [file, setFile] = useState(null);
    const [formError, setFormError] = useState('');

    // Submission state
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [isShortlisted, setIsShortlisted] = useState(false);
    const [submitPhase, setSubmitPhase] = useState(''); // 'analysing' | 'saving'

    // Live AI Screening Voice Interview state
    const [recordId, setRecordId] = useState(null);
    const [takingInterview, setTakingInterview] = useState(false);
    const [interviewStatus, setInterviewStatus] = useState('init'); // 'init' | 'ongoing' | 'loading_feedback' | 'completed'
    const [currentQuestion, setCurrentQuestion] = useState('');
    const [transcript, setTranscript] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [timeLeft, setTimeLeft] = useState(300); // 5 minutes in seconds
    const [turnCount, setTurnCount] = useState(1);
    const [violations, setViolations] = useState(0);
    const [feedbackData, setFeedbackData] = useState(null);
    const [isFullScreen, setIsFullScreen] = useState(false);
    const [proctorReady, setProctorReady] = useState(false);

    const recognitionRef = React.useRef(null);
    const timerIntervalRef = React.useRef(null);

    // TTS voice synthesis function
    const speakText = React.useCallback((text) => {
        if (isMuted || !('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel(); // Stop any ongoing synthesis
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.pitch = 1.0;
        window.speechSynthesis.speak(utterance);
    }, [isMuted]);

    // Initial setup for Web Speech recognition
    useEffect(() => {
        if (!takingInterview) return;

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
                    alert('Microphone access denied. Please allow microphone permission.');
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
    }, [takingInterview]);

    // ── Proctoring Hook ───────────────────────────────────────────────
    const handleProctorViolation = React.useCallback(async (violation) => {
        setViolations(prev => {
            const next = prev + 1;
            if (next >= 3) {
                alert('❌ 3 proctoring violations detected. Auto-submitting screening session for evaluation.');
                handleConcludeInterview();
            } else {
                const labels = {
                    phone_detected: '📱 Mobile phone detected in camera',
                    multiple_persons: '👥 Multiple persons detected',
                    audio_anomaly: '🔊 External audio/voice detected',
                    no_face_detected: '👤 No face detected in camera',
                    nervousness_detected: '⚠️ Nervousness or unusual expression detected'
                };
                alert(`⚠️ Warning: ${labels[violation.type] || 'Proctoring violation'} (${next}/3).`);
            }
            return next;
        });

        // Report to backend
        if (recordId) {
            try {
                await fetch(`${API_URL}/api/companies/careers/interview/violation`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        recordId,
                        violationType: violation.type,
                        confidence: violation.confidence
                    })
                });
            } catch (err) {
                console.error('Failed to log proctoring violation:', err);
            }
        }
    }, [recordId]);

    const {
        videoRef: proctorVideoRef,
        cameraStream,
        isModelLoading: proctorModelsLoading,
        modelError: proctorModelError,
        cameraReady,
        initCamera,
        loadModels,
        startProctoring,
        stopProctoring,
        stopCamera
    } = useProctoring({ onViolation: handleProctorViolation });

    // Video ref callback to attach stream dynamically
    const handleVideoRef = React.useCallback((node) => {
        if (node && cameraStream && node.srcObject !== cameraStream) {
            node.srcObject = cameraStream;
        }
        proctorVideoRef.current = node;
    }, [cameraStream, proctorVideoRef]);

    // Initialize camera + models when interview starts
    useEffect(() => {
        let cancelled = false;
        if (takingInterview && !proctorReady && !proctorModelError) {
            const init = async () => {
                const camOk = await initCamera();
                const modelsOk = await loadModels();
                if (!cancelled && camOk && modelsOk) {
                    setProctorReady(true);
                }
            };
            init();
        }
        return () => { cancelled = true; };
    }, [takingInterview, initCamera, loadModels, proctorReady, proctorModelError]);

    // Visibility and full-screen proctoring listeners
    useEffect(() => {
        if (!takingInterview || interviewStatus !== 'ongoing') return;

        // Start proctoring detection loops when interview goes live
        startProctoring();

        const onFSChange = () => setIsFullScreen(!!document.fullscreenElement);
        document.addEventListener('fullscreenchange', onFSChange);

        const handleVisibilityChange = async () => {
            if (document.hidden) {
                setViolations(prev => {
                    const next = prev + 1;
                    if (next >= 3) {
                        alert('❌ 3 tab switches detected. Auto-submitting screening session for evaluation.');
                        handleConcludeInterview();
                    } else {
                        alert(`⚠️ Warning: Tab switching detected (${next}/3). Please remain focused.`);
                    }
                    return next;
                });

                if (recordId) {
                    try {
                        await fetch(`${API_URL}/api/companies/careers/interview/violation`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ recordId, violationType: 'tab_switch' })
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
                    alert("⏰ Time's up! Concluding your screening interview.");
                    handleConcludeInterview();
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
    }, [takingInterview, interviewStatus, recordId, startProctoring, stopProctoring]);

    const handleStartScreeningInterview = async () => {
        try {
            setTakingInterview(true);
            setInterviewStatus('loading_start');

            // 1. Request camera and microphone access first
            const camOk = await initCamera();
            if (!camOk) {
                alert('Camera and microphone access is required to take the AI proctored interview.');
                setTakingInterview(false);
                setInterviewStatus('init');
                return;
            }

            // 2. Begin the backend session
            const res = await fetch(`${API_URL}/api/companies/careers/interview/start`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ recordId })
            });
            const data = await res.json();
            if (res.ok) {
                setCurrentQuestion(data.question);
                setInterviewStatus('ongoing');
                try {
                    await document.documentElement.requestFullscreen();
                    setIsFullScreen(true);
                } catch (e) {
                    console.warn('Could not automatically enter fullscreen:', e);
                }
                setTimeout(() => speakText(data.question), 600);
            } else {
                alert(data.message || 'Failed to start screening interview.');
                setTakingInterview(false);
            }
        } catch (err) {
            console.error(err);
            alert('Failed to start screening interview. Please refresh and try again.');
            setTakingInterview(false);
        }
    };

    const handleNextTurn = async () => {
        if (!transcript.trim()) {
            alert('Please speak or type your answer before submitting.');
            return;
        }

        if (recognitionRef.current && isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        }

        setInterviewStatus('loading_turn');

        try {
            const res = await fetch(`${API_URL}/api/companies/careers/interview/turn`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ recordId, answer: transcript })
            });
            const data = await res.json();

            if (res.ok) {
                if (data.isFinished) {
                    setFeedbackData(data.feedback);
                    setInterviewStatus('completed');
                    stopCamera();
                    if (document.fullscreenElement) document.exitFullscreen();
                } else {
                    setCurrentQuestion(data.question);
                    setTranscript('');
                    setTurnCount(prev => prev + 1);
                    setInterviewStatus('ongoing');
                    setTimeout(() => speakText(data.question), 400);
                }
            } else {
                alert(data.message || 'Error submitting answer.');
                setInterviewStatus('ongoing');
            }
        } catch (err) {
            console.error(err);
            alert('Network error. Please try again.');
            setInterviewStatus('ongoing');
        }
    };

    const handleConcludeInterview = async () => {
        if (recognitionRef.current && isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        }

        setInterviewStatus('loading_feedback');
        if (document.fullscreenElement) document.exitFullscreen();

        try {
            const res = await fetch(`${API_URL}/api/companies/careers/interview/conclude`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ recordId })
            });
            const data = await res.json();
            if (res.ok) {
                setFeedbackData(data.feedback);
                setInterviewStatus('completed');
                stopCamera();
            } else {
                alert(data.message || 'Failed to complete interview.');
                setInterviewStatus('ongoing');
            }
        } catch (err) {
            console.error(err);
            alert('Failed to complete interview.');
            setInterviewStatus('ongoing');
        }
    };

    const toggleListening = () => {
        if (!recognitionRef.current) {
            alert('Speech recognition is not supported in this browser. Please type your responses.');
            return;
        }

        if (isListening) {
            if (recognitionRef.current) recognitionRef.current.stop();
            setIsListening(false);
        } else {
            try {
                if (recognitionRef.current) recognitionRef.current.start();
                setIsListening(true);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const formatTime = (seconds) => {
        const m = Math.floor(seconds / 60);
        const s = seconds % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
    };

    useEffect(() => {
        fetchJobDetails();

        // Check if recordId parameter is present in the URL query string (direct link from email)
        const params = new URLSearchParams(window.location.search);
        const queryRecordId = params.get('recordId');
        if (queryRecordId) {
            setRecordId(queryRecordId);
            fetch(`${API_URL}/api/companies/careers/interview/status/${queryRecordId}`)
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        setName(data.candidateName || '');
                        setEmail(data.candidateEmail || '');
                        setIsShortlisted(data.isShortlisted === true);
                        setSubmitted(true);
                        if (data.interviewStatus) {
                            setInterviewStatus(data.interviewStatus);
                        }
                        if (data.interviewFeedback) {
                            setFeedbackData(data.interviewFeedback);
                        }
                    }
                })
                .catch(err => console.error('Failed to load candidate record:', err));
        }
    }, [screeningUrlId]);

    const fetchJobDetails = async () => {
        try {
            const res = await fetch(`${API_URL}/api/companies/careers/${screeningUrlId}`);
            const data = await res.json();
            if (res.ok) {
                setJob(data);
            } else {
                setJobError(data.message || 'This screening pipeline could not be found.');
            }
        } catch (err) {
            console.error('Failed to load job details:', err);
            setJobError('Failed to load job details. Please check your connection and refresh.');
        } finally {
            setLoadingJob(false);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        // Client-side validation
        if (!name.trim()) return setFormError('Please enter your full name.');
        if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
            return setFormError('Please enter a valid email address.');
        }
        if (!file) return setFormError('Please select your resume PDF to upload.');

        setSubmitting(true);
        setSubmitPhase('analysing');

        try {
            const formData = new FormData();
            formData.append('name', name.trim());
            formData.append('email', email.trim().toLowerCase());
            formData.append('resume', file);

            setSubmitPhase('saving');

            const res = await fetch(`${API_URL}/api/companies/careers/${screeningUrlId}`, {
                method: 'POST',
                body: formData  // No Content-Type header — browser sets multipart boundary automatically
            });

            const data = await res.json();

            if (!res.ok) {
                setFormError(data.message || 'Something went wrong. Please try again.');
                return;
            }

            setIsShortlisted(data.isShortlisted === true);
            setRecordId(data.recordId || null);
            setSubmitted(true);
        } catch (err) {
            console.error('Application submission error:', err);
            setFormError('Network error. Please check your connection and try again.');
        } finally {
            setSubmitting(false);
            setSubmitPhase('');
        }
    };

    // ── Loading ────────────────────────────────────────────────────────────────
    if (loadingJob) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fcfaf7' }}>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '44px', height: '44px', border: '3px solid #e0d9cf', borderTop: '3px solid #bf4624', borderRadius: '50%', margin: '0 auto 16px auto', animation: 'spin 0.8s linear infinite' }} />
                    <p style={{ fontWeight: 600, color: '#bf4624', fontSize: '0.95rem', margin: 0 }}>Loading Screening Portal...</p>
                </div>
            </div>
        );
    }

    // ── Job Not Found ──────────────────────────────────────────────────────────
    if (jobError) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fcfaf7', padding: '24px' }}>
                <div style={{ background: '#fff', padding: '40px', borderRadius: '20px', border: '1px solid #e0d9cf', maxWidth: '420px', textAlign: 'center', boxShadow: '0 4px 20px rgba(0,0,0,0.04)' }}>
                    <AlertTriangle size={48} style={{ color: '#ef4444', marginBottom: '16px' }} />
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '1.3rem', fontWeight: 800, color: '#1e1e10' }}>Pipeline Not Found</h3>
                    <p style={{ margin: 0, color: '#6b6a67', fontSize: '0.95rem', lineHeight: 1.6 }}>{jobError}</p>
                </div>
            </div>
        );
    }

    const companyName = job?.company?.companyName || 'the Company';
    const jobLocation = job?.company?.location || 'Remote';

    // ── B2B Screening AI Voice Interview Arena ──
    if (takingInterview) {
        if (interviewStatus === 'loading_start') {
            const canStart = proctorReady && cameraReady;
            return (
                <div style={arenaStyles.fullscreenBg}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={arenaStyles.editorialSpinner} />
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '24px', color: '#111110', fontFamily: "'Space Grotesk', sans-serif" }}>
                            Calibrating B2B Screening Room...
                        </h2>
                        <p style={{ color: '#6b6a67', marginTop: '10px', fontSize: '0.9rem', maxWidth: '360px', margin: '10px auto 0' }}>
                            Our AI interviewer is initializing and studying your resume analysis against the {job.title} job profile.
                        </p>

                        <div style={{ marginTop: '24px', position: 'relative', width: '320px', height: '240px', margin: '24px auto', background: '#000', borderRadius: '16px', overflow: 'hidden' }}>
                            <video ref={handleVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            {!cameraReady && !proctorModelError && (
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', background: 'rgba(0,0,0,0.5)' }}>
                                    <Loader2 className="animate-spin" size={24} style={{ marginBottom: '8px' }} />
                                    <span>Requesting camera access...</span>
                                </div>
                            )}
                            {cameraReady && proctorModelsLoading && (
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#fff', background: 'rgba(0,0,0,0.5)' }}>
                                    <Loader2 className="animate-spin" size={24} style={{ marginBottom: '8px' }} />
                                    <span>Loading proctoring models...</span>
                                </div>
                            )}
                            {proctorModelError && (
                                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#ef4444', background: 'rgba(0,0,0,0.8)', padding: '16px', textAlign: 'center' }}>
                                    <AlertTriangle size={24} style={{ marginBottom: '8px' }} />
                                    <span style={{ fontSize: '0.85rem' }}>{proctorModelError}</span>
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            );
        }

        if (interviewStatus === 'loading_feedback') {
            return (
                <div style={arenaStyles.fullscreenBg}>
                    <div style={{ textAlign: 'center' }}>
                        <div style={arenaStyles.editorialSpinner} />
                        <h2 style={{ fontSize: '1.4rem', fontWeight: 800, marginTop: '24px', color: '#111110', fontFamily: "'Space Grotesk', sans-serif" }}>
                            Compiling Assessment Feedback...
                        </h2>
                        <p style={{ color: '#6b6a67', marginTop: '10px', fontSize: '0.9rem', maxWidth: '360px', margin: '10px auto 0' }}>
                            The technical assessor is grading your responses, evaluating depth, and compiling a structured report for {companyName}.
                        </p>
                    </div>
                </div>
            );
        }

        if (interviewStatus === 'completed' && feedbackData) {
            const score = feedbackData.score || 0;
            let statusTitle = '';
            let statusSubtitle = '';
            let statusText = '';
            let statusIcon = '📋';
            let iconBg = '#f3f4f6';
            let statusColor = '#374151';
            let borderStyle = '1px solid #e0d9cf';
            let cardBg = '#fff';

            if (score < 40) {
                statusTitle = 'Application Status: Not Shortlisted';
                statusSubtitle = 'Thank you for your interest and effort!';
                statusText = `We appreciate the time you took to complete the AI voice screening interview. Unfortunately, after evaluating your technical responses, your profile does not match our current needs for this specific role at ${companyName}. We wish you the best of luck in your career search.`;
                statusIcon = '✕';
                iconBg = '#fee2e2';
                statusColor = '#dc2626';
                borderStyle = '1px solid #fca5a5';
                cardBg = '#fffdfd';
            } else if (score >= 40 && score <= 50) {
                statusTitle = 'Application Status: Waitlisted';
                statusSubtitle = 'You are on the shortlist waiting pool!';
                statusText = `You did a great job in the AI voice screening interview. Your technical evaluation is solid, and we have placed your application in our active candidate waitlist for ${companyName}. We will reach out to you if a vacancy opens up or if we decide to move you forward to the next steps.`;
                statusIcon = '⏳';
                iconBg = '#fef3c7';
                statusColor = '#d97706';
                borderStyle = '1px solid #fcd34d';
                cardBg = '#fffdfa';
            } else {
                statusTitle = 'Application Status: Selected!';
                statusSubtitle = 'Congratulations! You have been selected for the next round.';
                statusText = `Excellent job! Your performance in the AI voice screening interview was outstanding. You have been selected to move forward to the next round of interviews with the hiring team at ${companyName}. Please keep an eye on your inbox, as we will contact you shortly with the scheduling details.`;
                statusIcon = '🎉';
                iconBg = '#dcfce7';
                statusColor = '#16a34a';
                borderStyle = '1px solid #86efac';
                cardBg = '#fafdfb';
            }

            return (
                <div style={arenaStyles.completedBg}>
                    <div style={{ ...arenaStyles.feedbackContainer, maxWidth: '640px', padding: '40px 32px' }}>
                        <div style={{ textAlign: 'center', marginBottom: '28px' }}>
                            <div style={{
                                width: '80px',
                                height: '80px',
                                background: iconBg,
                                borderRadius: '50%',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '36px',
                                color: statusColor,
                                margin: '0 auto 24px auto',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.04)'
                            }}>
                                {statusIcon}
                            </div>
                            <span style={{
                                background: 'rgba(191,70,36,0.08)',
                                color: '#bf4624',
                                fontWeight: 800,
                                fontSize: '0.74rem',
                                padding: '4px 12px',
                                borderRadius: '20px',
                                letterSpacing: '0.06em',
                                textTransform: 'uppercase'
                            }}>
                                Screening Phase Complete
                            </span>
                            <h1 style={{ fontSize: '1.9rem', fontWeight: 800, color: '#1e1e10', margin: '14px 0 8px 0', lineHeight: 1.25 }}>
                                {statusTitle}
                            </h1>
                            <p style={{ fontSize: '1.02rem', fontWeight: 600, color: statusColor, margin: 0 }}>
                                {statusSubtitle}
                            </p>
                        </div>

                        <div style={{
                            background: cardBg,
                            border: borderStyle,
                            borderRadius: '16px',
                            padding: '28px',
                            textAlign: 'left',
                            boxShadow: '0 6px 20px rgba(0,0,0,0.015)',
                            lineHeight: 1.65,
                            fontSize: '0.94rem',
                            color: '#4a4947'
                        }}>
                            {statusText}
                        </div>

                        <div style={{ textAlign: 'center', marginTop: '32px' }}>
                            <p style={{ margin: 0, color: '#9c9b98', fontSize: '0.84rem' }}>
                                Your screening profile is securely saved. You may now close this browser tab.
                            </p>
                        </div>
                    </div>
                </div>
            );
        }

        return (
            <div style={arenaStyles.interviewArenaBg}>
                <div style={arenaStyles.arenaHeader}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <ShieldCheck style={{ color: '#bf4624', width: '22px', height: '22px' }} />
                        <div>
                            <span style={arenaStyles.arenaProctorTag}>AI PROCTORED ACTIVE</span>
                            <div style={arenaStyles.arenaViolations}>Violations: {violations}/3</div>
                        </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        <button
                            onClick={() => setIsMuted(prev => !prev)}
                            style={arenaStyles.muteBtn}
                            title={isMuted ? "Unmute AI Voice" : "Mute AI Voice"}
                        >
                            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                        </button>
                        <div style={arenaStyles.turnIndicator}>TURN {turnCount} / 5</div>
                        <div style={arenaStyles.countdownTimer}>{formatTime(timeLeft)}</div>
                    </div>
                </div>

                <div style={arenaStyles.arenaMain}>
                    {/* Left: AI Interviewer */}
                    <div style={arenaStyles.interviewerPanel}>
                        <div style={arenaStyles.avatarCircle}>
                            <div style={{ ...arenaStyles.avatarRing, animation: isListening ? 'pulse 2s infinite' : 'none' }} />
                            <span style={{ fontSize: '2.5rem' }}>🤖</span>
                        </div>
                        <div style={arenaStyles.avatarName}>SlashCareers AI Screener</div>
                        <div style={arenaStyles.avatarRole}>Technical Screener for {job.title}</div>

                        <div style={arenaStyles.speechBox}>
                            <div style={arenaStyles.speechBoxQuote}>“</div>
                            {interviewStatus === 'loading_turn' ? (
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: '#bf4624' }}>
                                    <Loader2 className="animate-spin" size={32} />
                                    <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>Analyzing answer and preparing next question...</span>
                                </div>
                            ) : (
                                <p style={arenaStyles.speechBoxText}>{currentQuestion}</p>
                            )}
                        </div>

                        <button
                            onClick={() => speakText(currentQuestion)}
                            style={arenaStyles.listenAgainBtn}
                            disabled={interviewStatus === 'loading_turn'}
                        >
                            <Volume2 size={16} /> Listen to Question
                        </button>
                    </div>

                    {/* Right: Response capturing */}
                    <div style={arenaStyles.responsePanel}>
                        <h3 style={arenaStyles.responseTitle}>Your Response</h3>

                        <textarea
                            value={transcript}
                            onChange={(e) => setTranscript(e.target.value)}
                            placeholder="Speak clearly using the microphone button below, or type your answer directly here..."
                            style={arenaStyles.responseTextArea}
                            disabled={interviewStatus === 'loading_turn'}
                        />

                        <div style={arenaStyles.voiceControlBar}>
                            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                                <button
                                    onClick={toggleListening}
                                    style={{
                                        ...arenaStyles.micToggleBtn,
                                        background: isListening ? '#ef4444' : '#bf4624',
                                        boxShadow: isListening ? '0 4px 16px rgba(239,68,68,0.3)' : '0 4px 16px rgba(191,70,36,0.3)'
                                    }}
                                    disabled={interviewStatus === 'loading_turn'}
                                >
                                    {isListening ? <MicOff size={22} color="#fff" /> : <Mic size={22} color="#fff" />}
                                </button>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#1e1e10' }}>
                                        {isListening ? 'Microphone Active' : 'Microphone Inactive'}
                                    </div>
                                    <div style={{ fontSize: '0.78rem', color: '#6b6a67' }}>
                                        {isListening ? 'Speak now. The engine is transcribing...' : 'Click the mic button to start speaking.'}
                                    </div>
                                </div>
                            </div>

                            <button
                                onClick={handleNextTurn}
                                disabled={!transcript.trim() || interviewStatus === 'loading_turn'}
                                style={{
                                    ...arenaStyles.submitTurnBtn,
                                    opacity: transcript.trim() && interviewStatus !== 'loading_turn' ? 1 : 0.6,
                                    cursor: transcript.trim() && interviewStatus !== 'loading_turn' ? 'pointer' : 'not-allowed'
                                }}
                            >
                                {interviewStatus === 'loading_turn' ? <Loader2 className="animate-spin" size={16} /> : <Send size={16} />}
                                {interviewStatus === 'loading_turn' ? ' Submitting...' : ' Submit Answer'}
                            </button>
                        </div>

                        <div style={arenaStyles.footerOptions}>
                            <button
                                onClick={handleConcludeInterview}
                                style={arenaStyles.concludeEarlyBtn}
                                disabled={interviewStatus === 'loading_turn'}
                            >
                                Conclude Screening Interview Early & Submit
                            </button>
                        </div>
                    </div>
                </div>

                {/* Floating PiP Webcam Preview */}
                <div style={{ position: 'fixed', bottom: '24px', right: '24px', width: '240px', height: '160px', borderRadius: '16px', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.15)', border: '2px solid rgba(255,255,255,0.1)', background: '#000', zIndex: 100 }}>
                    <video ref={handleVideoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{ position: 'absolute', top: '10px', left: '10px', background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', padding: '4px 10px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.7rem', fontWeight: 700, color: '#fff', letterSpacing: '0.04em' }}>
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
                    @keyframes spin { to { transform: rotate(360deg); } }
                `}</style>
            </div>
        );
    }

    // ── SUCCESS SCREEN ─────────────────────────────────────────────────────────
    if (submitted) {
        return (
            <div style={{ minHeight: '100vh', background: '#fcfaf7', fontFamily: "'Inter', sans-serif", display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 24px', boxSizing: 'border-box' }}>
                <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '24px', padding: '56px 48px', maxWidth: '520px', width: '100%', textAlign: 'center', boxShadow: '0 4px 24px rgba(0,0,0,0.04)' }}>
                    {isShortlisted ? (
                        <>
                            <div style={{ width: '80px', height: '80px', background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px auto' }}>
                                <ShieldCheck size={40} style={{ color: '#16a34a' }} />
                            </div>
                            <h2 style={{ fontSize: '1.9rem', fontWeight: 800, color: '#16a34a', margin: '0 0 16px 0', lineHeight: 1.2 }}>
                                Screened Successfully!
                            </h2>
                            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '16px', padding: '20px 24px', marginBottom: '20px' }}>
                                <p style={{ margin: 0, color: '#15803d', fontSize: '1.05rem', fontWeight: 700, lineHeight: 1.55 }}>
                                    🎉 Your resume has been shortlisted! Take your AI Voice Interview now.
                                </p>
                            </div>
                            <p style={{ color: '#6b6a67', fontSize: '0.92rem', margin: '0 0 24px 0', lineHeight: 1.6 }}>
                                You are invited to take a <strong>5-minute dynamic live voice screening interview</strong> right now. This will evaluate your technical depth and complete your application.
                            </p>
                            <button
                                onClick={handleStartScreeningInterview}
                                style={{
                                    width: '100%',
                                    background: '#bf4624',
                                    color: '#fff',
                                    border: 'none',
                                    padding: '16px 24px',
                                    borderRadius: '12px',
                                    fontSize: '1rem',
                                    fontWeight: 800,
                                    cursor: 'pointer',
                                    boxShadow: '0 4px 16px rgba(191,70,36,0.25)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '8px'
                                }}
                            >
                                🎙️ Start Live Voice Interview
                            </button>
                        </>
                    ) : (
                        <>
                            <div style={{ width: '80px', height: '80px', background: 'rgba(191,70,36,0.1)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 28px auto' }}>
                                <CheckCircle size={40} style={{ color: '#bf4624' }} />
                            </div>
                            <h2 style={{ fontSize: '1.9rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 14px 0', lineHeight: 1.2 }}>
                                Application Submitted!
                            </h2>
                            <p style={{ color: '#6b6a67', fontSize: '0.97rem', lineHeight: 1.7, margin: '0 0 8px 0' }}>
                                Thank you, <strong style={{ color: '#1e1e10' }}>{name}</strong>! Your profile has been received by <strong style={{ color: '#1e1e10' }}>{companyName}</strong>.
                            </p>
                            <p style={{ color: '#9c9b98', fontSize: '0.88rem', lineHeight: 1.6, margin: 0 }}>
                                The recruiting team will review your qualifications and reach out if your profile matches their requirements.
                            </p>
                        </>
                    )}
                </div>
            </div>
        );
    }

    // ── MAIN FORM ──────────────────────────────────────────────────────────────
    return (
        <div style={{ minHeight: '100vh', background: '#fcfaf7', fontFamily: "'Inter', sans-serif", padding: '40px 24px', boxSizing: 'border-box' }}>
            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                .screen-input:focus { border-color: #bf4624 !important; background: #fff !important; }
            `}</style>
            <div style={{ maxWidth: '1040px', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: '28px' }}>

                {/* ── Job Header ── */}
                <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '24px', padding: '36px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', boxShadow: '0 2px 12px rgba(0,0,0,0.03)', flexWrap: 'wrap', gap: '20px' }}>
                    <div>
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#6b6a67', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                            Careers at {companyName}
                        </span>
                        <h1 style={{ margin: '8px 0 10px 0', fontSize: '2.1rem', fontWeight: 800, color: '#bf4624', lineHeight: 1.15 }}>
                            {job.title}
                        </h1>
                        <p style={{ margin: 0, color: '#6b6a67', fontWeight: 600, fontSize: '0.92rem' }}>
                            📍 {jobLocation}
                        </p>
                    </div>
                    <div style={{ background: 'rgba(191, 70, 36, 0.08)', padding: '20px 28px', borderRadius: '18px', textAlign: 'center', flexShrink: 0 }}>
                        <Sparkles size={28} style={{ color: '#bf4624', display: 'block', margin: '0 auto 8px auto' }} />
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#bf4624', display: 'block', letterSpacing: '0.05em', textTransform: 'uppercase' }}>
                            AI Resume Screening
                        </span>
                    </div>
                </div>

                {/* ── Two Column Grid ── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '28px', alignItems: 'flex-start' }}>

                    {/* ── LEFT: Application Form ── */}
                    <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '24px', padding: '40px', boxShadow: '0 2px 12px rgba(0,0,0,0.03)' }}>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 6px 0' }}>
                            Apply for this Role
                        </h2>
                        <p style={{ color: '#6b6a67', fontSize: '0.88rem', lineHeight: 1.6, margin: '0 0 28px 0' }}>
                            No account needed. Fill in your details, upload your resume, and our AI will instantly evaluate your fit.
                        </p>

                        {/* Inline Error */}
                        {formError && (
                            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', padding: '12px 16px', marginBottom: '20px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                <AlertTriangle size={17} style={{ color: '#ef4444', flexShrink: 0, marginTop: '2px' }} />
                                <span style={{ fontSize: '0.87rem', color: '#b91c1c', fontWeight: 600, lineHeight: 1.45 }}>{formError}</span>
                            </div>
                        )}

                        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>

                            {/* Full Name */}
                            <div>
                                <label style={labelStyle}>
                                    Full Name <span style={{ color: '#ef4444' }}>*</span>
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <User size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#c4c2bf', pointerEvents: 'none' }} />
                                    <input
                                        className="screen-input"
                                        type="text"
                                        placeholder="e.g. Rahul Sharma"
                                        value={name}
                                        onChange={(e) => { setName(e.target.value); setFormError(''); }}
                                        disabled={submitting}
                                        style={inputStyle}
                                    />
                                </div>
                            </div>

                            {/* Email */}
                            <div>
                                <label style={labelStyle}>
                                    Email Address <span style={{ color: '#ef4444' }}>*</span>
                                </label>
                                <div style={{ position: 'relative' }}>
                                    <Mail size={16} style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', color: '#c4c2bf', pointerEvents: 'none' }} />
                                    <input
                                        className="screen-input"
                                        type="email"
                                        placeholder="e.g. rahul@example.com"
                                        value={email}
                                        onChange={(e) => { setEmail(e.target.value); setFormError(''); }}
                                        disabled={submitting}
                                        style={inputStyle}
                                    />
                                </div>
                            </div>

                            {/* Resume Upload */}
                            <div>
                                <label style={labelStyle}>
                                    Resume / CV (PDF) <span style={{ color: '#ef4444' }}>*</span>
                                </label>
                                <label style={{
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '10px',
                                    border: `2px dashed ${file ? '#bf4624' : '#e0d9cf'}`,
                                    padding: '28px 20px',
                                    borderRadius: '16px',
                                    background: file ? 'rgba(191,70,36,0.03)' : '#faf8f5',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    transition: 'all 0.2s ease',
                                    textAlign: 'center'
                                }}>
                                    {file ? (
                                        <>
                                            <FileText size={28} style={{ color: '#bf4624' }} />
                                            <div>
                                                <p style={{ margin: 0, fontWeight: 700, color: '#bf4624', fontSize: '0.9rem' }}>✓ {file.name}</p>
                                                <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: '#9c9b98' }}>Click to change file</p>
                                            </div>
                                        </>
                                    ) : (
                                        <>
                                            <Upload size={28} style={{ color: '#c4c2bf' }} />
                                            <div>
                                                <p style={{ margin: 0, color: '#6b6a67', fontSize: '0.9rem', fontWeight: 600 }}>Click to upload your resume</p>
                                                <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: '#9c9b98' }}>PDF format only · Max 5MB</p>
                                            </div>
                                        </>
                                    )}
                                    <input
                                        type="file"
                                        accept="application/pdf"
                                        disabled={submitting}
                                        onChange={(e) => { setFile(e.target.files[0]); setFormError(''); }}
                                        style={{ display: 'none' }}
                                    />
                                </label>
                            </div>

                            {/* Submit Button */}
                            <button
                                type="submit"
                                disabled={submitting}
                                style={{
                                    padding: '16px 24px',
                                    borderRadius: '14px',
                                    border: 'none',
                                    cursor: submitting ? 'not-allowed' : 'pointer',
                                    fontWeight: 800,
                                    fontSize: '0.97rem',
                                    background: submitting ? '#d4a898' : '#bf4624',
                                    color: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    gap: '10px',
                                    boxShadow: submitting ? 'none' : '0 4px 16px rgba(191,70,36,0.25)',
                                    transition: 'all 0.2s ease',
                                    width: '100%'
                                }}
                            >
                                {submitting ? (
                                    <>
                                        <div style={{ width: '18px', height: '18px', border: '2px solid rgba(255,255,255,0.3)', borderTop: '2px solid #fff', borderRadius: '50%', animation: 'spin 0.8s linear infinite', flexShrink: 0 }} />
                                        {submitPhase === 'analysing' ? 'Analysing Resume with AI...' : 'Submitting to Recruiter...'}
                                    </>
                                ) : 'Submit Application →'}
                            </button>

                            <p style={{ margin: 0, fontSize: '0.78rem', color: '#9c9b98', textAlign: 'center', lineHeight: 1.5 }}>
                                Your resume is processed by AI to match against this role's requirements. No account required.
                            </p>
                        </form>
                    </div>

                    {/* ── RIGHT: Job Info ── */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

                        <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '20px', padding: '28px 32px', boxShadow: '0 2px 12px rgba(0,0,0,0.03)' }}>
                            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 14px 0' }}>About this Role</h3>
                            <p style={{ margin: 0, color: '#6b6a67', fontSize: '0.9rem', lineHeight: 1.7, whiteSpace: 'pre-line' }}>
                                {job.description}
                            </p>
                        </div>

                        {job.requiredSkills?.length > 0 && (
                            <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '20px', padding: '28px 32px', boxShadow: '0 2px 12px rgba(0,0,0,0.03)' }}>
                                <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 14px 0' }}>Required Skills</h3>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                                    {job.requiredSkills.map((s, idx) => (
                                        <span key={idx} style={{
                                            padding: '5px 12px',
                                            borderRadius: '8px',
                                            background: '#faf8f5',
                                            border: '1px solid #e0d9cf',
                                            fontSize: '0.8rem',
                                            color: '#bf4624',
                                            fontWeight: 700
                                        }}>{s}</span>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div style={{ background: 'rgba(191,70,36,0.04)', border: '1px solid rgba(191,70,36,0.15)', borderRadius: '16px', padding: '20px 24px' }}>
                            <p style={{ margin: 0, fontSize: '0.83rem', color: '#7a3818', lineHeight: 1.65 }}>
                                <strong>🤖 How it works:</strong> After you submit, our AI instantly reads your resume and scores it against the job requirements. If you score above 70%, you'll receive a shortlisting email from the recruiting team.
                            </p>
                        </div>

                    </div>
                </div>
            </div>
        </div>
    );
};

export default CustomScreeningLanding;

const arenaStyles = {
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
    editorialSpinner: {
        width: '56px',
        height: '56px',
        border: '3px solid #e0d9cf',
        borderTop: '3px solid #bf4624',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        margin: '0 auto'
    },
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
        background: '#fff',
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
        background: '#faf8f5',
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
        background: '#faf8f5',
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
        background: '#fff',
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
        background: '#faf8f5',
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
    interviewArenaBg: {
        minHeight: '100vh',
        background: '#f2ede4',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Inter', sans-serif"
    },
    arenaHeader: {
        background: '#fff',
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
    muteBtn: {
        background: 'transparent',
        border: 'none',
        color: '#6b6a67',
        cursor: 'pointer',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8px',
        borderRadius: '50%',
        transition: 'all 0.2s',
        outline: 'none'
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
        background: '#fff',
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
        background: '#faf8f5',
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
        background: '#faf8f5',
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
        cursor: 'pointer',
        background: '#fff',
        outline: 'none'
    },
    responsePanel: {
        background: '#fff',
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
        background: '#faf8f5',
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
        background: '#faf8f5',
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
        transition: 'all 0.2s',
        outline: 'none'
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
        boxShadow: '0 2px 8px rgba(191,70,36,0.15)',
        outline: 'none'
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
        paddingBottom: '2px',
        background: 'none',
        border: 'none',
        outline: 'none'
    }
};
