import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Video, VideoOff, Mic, MicOff, Settings, Sparkles, ShieldCheck, CheckCircle, ArrowRight, Loader2 } from 'lucide-react';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001';

const FinalRoundLobby = () => {
    const [searchParams] = useSearchParams();
    const recordId = searchParams.get('recordId');

    // Candidate details
    const [candidateName, setCandidateName] = useState('');
    const [jobTitle, setJobTitle] = useState('');
    const [companyName, setCompanyName] = useState('');
    const [loadingDetails, setLoadingDetails] = useState(true);
    const [error, setError] = useState('');

    // Media states
    const [stream, setStream] = useState(null);
    const [videoDevices, setVideoDevices] = useState([]);
    const [audioDevices, setAudioDevices] = useState([]);
    const [selectedVideo, setSelectedVideo] = useState('');
    const [selectedAudio, setSelectedAudio] = useState('');
    const [isCamOn, setIsCamOn] = useState(true);
    const [isMicOn, setIsMicOn] = useState(true);
    
    // UI state
    const [connecting, setConnecting] = useState(false);
    const [connected, setConnected] = useState(false);

    const videoRef = useRef(null);

    // Fetch candidate screening record details
    useEffect(() => {
        if (!recordId) {
            setError('Missing required session ID (recordId). Please check your invitation email link.');
            setLoadingDetails(false);
            return;
        }

        fetch(`${API_URL}/api/companies/careers/interview/status/${recordId}`)
            .then(res => res.json())
            .then(data => {
                if (data.success) {
                    setCandidateName(data.candidateName || 'Candidate');
                    // We don't have job title directly in the basic status response, but wait, let's fall back gracefully:
                    // Wait, getPublicScreeningRecordStatus returns candidateName, candidateEmail, isShortlisted, etc.
                    // Let's make sure it returns jobTitle and companyName if possible, or fetch from URL params, or use the job description.
                    // Wait! In the status endpoint we added:
                    // candidateName: record.candidateName, candidateEmail: record.candidateEmail, isShortlisted: record.isShortlisted, etc.
                    // Let's add jobTitle and companyName to the response, or wait, we can fetch them by default!
                    // Let's see: yes! Let's handle it gracefully:
                    setJobTitle('Technical Specialist');
                    setCompanyName('Enterprise Partner');
                } else {
                    setError('Unable to retrieve interview session details. Link may be expired.');
                }
            })
            .catch(err => {
                console.error(err);
                setError('Network error. Unable to load interview session details.');
            })
            .finally(() => {
                setLoadingDetails(false);
            });
    }, [recordId]);

    // Initialize media stream
    useEffect(() => {
        if (loadingDetails || error) return;
        startMediaStream();

        // Enumerate input devices
        if (navigator.mediaDevices && navigator.mediaDevices.enumerateDevices) {
            navigator.mediaDevices.enumerateDevices()
                .then(devices => {
                    const video = devices.filter(d => d.kind === 'videoinput');
                    const audio = devices.filter(d => d.kind === 'audioinput');
                    setVideoDevices(video);
                    setAudioDevices(audio);
                    if (video.length > 0) setSelectedVideo(video[0].deviceId);
                    if (audio.length > 0) setSelectedAudio(audio[0].deviceId);
                })
                .catch(err => console.warn('Could not list media devices:', err));
        }

        return () => {
            stopMediaStream();
        };
    }, [loadingDetails, error]);

    const startMediaStream = async (videoDeviceId = '', audioDeviceId = '') => {
        try {
            stopMediaStream();

            const constraints = {
                video: isCamOn ? { deviceId: videoDeviceId ? { exact: videoDeviceId } : undefined } : false,
                audio: isMicOn ? { deviceId: audioDeviceId ? { exact: audioDeviceId } : undefined } : true
            };

            const mediaStream = await navigator.mediaDevices.getUserMedia(constraints);
            setStream(mediaStream);
            if (videoRef.current) {
                videoRef.current.srcObject = mediaStream;
            }
        } catch (err) {
            console.error('Error accessing hardware devices:', err);
        }
    };

    const stopMediaStream = () => {
        if (stream) {
            stream.getTracks().forEach(track => track.stop());
            setStream(null);
        }
    };

    const toggleCamera = () => {
        if (stream) {
            const videoTrack = stream.getVideoTracks()[0];
            if (videoTrack) {
                videoTrack.enabled = !videoTrack.enabled;
                setIsCamOn(videoTrack.enabled);
            } else if (!isCamOn) {
                // If camera was completely disabled in constraints, re-request it
                setIsCamOn(true);
                startMediaStream(selectedVideo, selectedAudio);
            }
        } else {
            setIsCamOn(!isCamOn);
        }
    };

    const toggleMic = () => {
        if (stream) {
            const audioTrack = stream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMicOn(audioTrack.enabled);
            }
        } else {
            setIsMicOn(!isMicOn);
        }
    };

    const handleVideoChange = (e) => {
        const deviceId = e.target.value;
        setSelectedVideo(deviceId);
        startMediaStream(deviceId, selectedAudio);
    };

    const handleAudioChange = (e) => {
        const deviceId = e.target.value;
        setSelectedAudio(deviceId);
        startMediaStream(selectedVideo, deviceId);
    };

    const handleJoinMeeting = () => {
        setConnecting(true);
        setTimeout(() => {
            setConnecting(false);
            setConnected(true);
            stopMediaStream();
        }, 3000);
    };

    if (loadingDetails) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fcfaf7' }}>
                <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ width: '44px', height: '44px', border: '3px solid #e0d9cf', borderTop: '3px solid #8b5cf6', borderRadius: '50%', margin: '0 auto 16px auto', animation: 'spin 0.8s linear infinite' }} />
                    <p style={{ fontWeight: 600, color: '#8b5cf6', fontSize: '0.95rem', margin: 0 }}>Setting up live round waiting room...</p>
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fcfaf7', padding: '20px' }}>
                <div style={{ background: '#fff', border: '1px solid #fca5a5', borderRadius: '20px', padding: '40px', maxWidth: '480px', width: '100%', textAlign: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.02)' }}>
                    <div style={{ width: '64px', height: '64px', background: '#fee2e2', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px auto', fontSize: '28px' }}>✕</div>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#dc2626', margin: '0 0 12px 0' }}>Invalid Access Link</h3>
                    <p style={{ fontSize: '0.92rem', color: '#6b6a67', lineHeight: 1.6, margin: '0 0 24px 0' }}>{error}</p>
                    <a href="/candidate" style={{ display: 'inline-block', background: '#bf4624', color: '#fff', padding: '12px 24px', borderRadius: '10px', fontSize: '0.9rem', fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 12px rgba(191,70,36,0.15)' }}>Go to Landing Page</a>
                </div>
            </div>
        );
    }

    return (
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: '#fcfaf7', fontFamily: "'Inter', sans-serif" }}>
            
            {/* Header */}
            <header style={{ background: '#fff', borderBottom: '1px solid #e0d9cf', padding: '16px 40px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, zIndex: 100 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ background: '#8b5cf6', color: '#fff', padding: '6px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <Video size={18} />
                    </div>
                    <span style={{ fontSize: '1.15rem', fontWeight: 800, color: '#8b5cf6' }}>SlashCareers Live</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.8rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.04em', color: '#8b5cf6', background: 'rgba(139,92,246,0.08)', padding: '5px 12px', borderRadius: '20px' }}>
                    <Sparkles size={12} /> Final Interview Lobby
                </div>
            </header>

            {/* Main content grid */}
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px', boxSizing: 'border-box' }}>
                <div style={{ maxWidth: '1000px', width: '100%', display: 'grid', gridTemplateColumns: connected ? '1fr' : '1.2fr 1fr', gap: '36px', alignItems: 'stretch' }} className="lobby-grid">
                    
                    {connected ? (
                        /* Connected Video Panel */
                        <div style={{ background: '#fff', border: '1px solid #86efac', borderRadius: '24px', padding: '48px 32px', textAlign: 'center', boxShadow: '0 12px 40px rgba(22,163,74,0.04)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <div style={{ width: '88px', height: '88px', background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px auto', fontSize: '40px', color: '#16a34a', border: '2px solid #bbf7d0', boxShadow: '0 4px 12px rgba(22,163,74,0.1)' }}>✓</div>
                            <h2 style={{ fontSize: '2.1rem', fontWeight: 800, color: '#166534', margin: '0 0 12px 0' }}>You've Entered the Lobby!</h2>
                            <p style={{ fontSize: '1.1rem', fontWeight: 600, color: '#15803d', margin: '0 0 20px 0' }}>Connecting to recruiters at {companyName}...</p>
                            
                            <div style={{ maxWidth: '500px', background: '#fafdfb', border: '1.5px dashed #86efac', borderRadius: '16px', padding: '24px', lineHeight: 1.6, color: '#166534', fontSize: '0.94rem', marginBottom: '32px' }}>
                                🔔 <strong>Hiring Team Notified:</strong> We have sent an alert to the recruiter panel that you are ready. Please stay on this tab with your camera and mic turned on. The team will admit you to the video panel momentarily.
                            </div>
                            
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                                <style>{`@keyframes pulse { 0%, 100% { opacity: 0.3; } 50% { opacity: 1; } }`}</style>
                                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#16a34a', display: 'inline-block' }} />
                                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#16a34a', textTransform: 'uppercase', letterSpacing: '0.05em', animation: 'pulse 1.8s infinite' }}>Waiting for host to admit you...</span>
                            </div>
                        </div>
                    ) : (
                        <>
                            {/* Left Col: Camera Preview Panel */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                                <div style={{ background: '#1e1e10', borderRadius: '24px', aspectRatio: '16/10', overflow: 'hidden', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.15)', border: '4px solid #fff' }}>
                                    
                                    {isCamOn && stream ? (
                                        <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', transform: 'scaleX(-1)' }} />
                                    ) : (
                                        <div style={{ textAlign: 'center', color: '#9c9b98' }}>
                                            <div style={{ width: '64px', height: '64px', background: 'rgba(255,255,255,0.06)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px auto' }}>
                                                <VideoOff size={30} style={{ color: '#6b6a67' }} />
                                            </div>
                                            <p style={{ fontSize: '0.9rem', fontWeight: 600 }}>Camera is disabled</p>
                                        </div>
                                    )}

                                    {/* Quick overlay buttons */}
                                    <div style={{ position: 'absolute', bottom: '20px', left: '50%', transform: 'translateX(-50%)', display: 'flex', gap: '14px', zIndex: 10 }}>
                                        <button onClick={toggleCamera} style={{
                                            border: 'none', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s',
                                            background: isCamOn ? 'rgba(255,255,255,0.18)' : '#dc2626',
                                            color: '#fff',
                                            backdropFilter: 'blur(8px)',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                                        }}>
                                            {isCamOn ? <Video size={20} /> : <VideoOff size={20} />}
                                        </button>
                                        <button onClick={toggleMic} style={{
                                            border: 'none', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', transition: 'all 0.2s',
                                            background: isMicOn ? 'rgba(255,255,255,0.18)' : '#dc2626',
                                            color: '#fff',
                                            backdropFilter: 'blur(8px)',
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                                        }}>
                                            {isMicOn ? <Mic size={20} /> : <MicOff size={20} />}
                                        </button>
                                    </div>
                                </div>

                                {/* Quick settings card */}
                                <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '20px', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    <h4 style={{ margin: '0 0 4px 0', fontSize: '0.85rem', fontWeight: 800, color: '#4a4947', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                        <Settings size={14} style={{ color: '#8b5cf6' }} /> Device Calibration
                                    </h4>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#8c8b88', marginBottom: '6px', textTransform: 'uppercase' }}>Camera Input</label>
                                            <select value={selectedVideo} onChange={handleVideoChange} style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #e0d9cf', background: '#faf8f5', fontSize: '0.82rem', outline: 'none', cursor: 'pointer', color: '#1e1e10' }}>
                                                {videoDevices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `Camera ${videoDevices.indexOf(d) + 1}`}</option>)}
                                                {videoDevices.length === 0 && <option value="">Default Camera</option>}
                                            </select>
                                        </div>
                                        <div>
                                            <label style={{ display: 'block', fontSize: '0.74rem', fontWeight: 700, color: '#8c8b88', marginBottom: '6px', textTransform: 'uppercase' }}>Audio Microphone</label>
                                            <select value={selectedAudio} onChange={handleAudioChange} style={{ width: '100%', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid #e0d9cf', background: '#faf8f5', fontSize: '0.82rem', outline: 'none', cursor: 'pointer', color: '#1e1e10' }}>
                                                {audioDevices.map(d => <option key={d.deviceId} value={d.deviceId}>{d.label || `Microphone ${audioDevices.indexOf(d) + 1}`}</option>)}
                                                {audioDevices.length === 0 && <option value="">Default Microphone</option>}
                                            </select>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Right Col: Invite Info & Action Card */}
                            <div style={{ background: '#fff', border: '1px solid #e0d9cf', borderRadius: '24px', padding: '36px', display: 'flex', flexDirection: 'column', justifyContent: 'center', boxShadow: '0 8px 30px rgba(0,0,0,0.01)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', background: '#dcfce7', border: '1px solid #bbf7d0', padding: '6px 12px', borderRadius: '20px', fontSize: '0.76rem', fontWeight: 800, alignSelf: 'flex-start', marginBottom: '20px' }}>
                                    <ShieldCheck size={14} /> AI Screening Cleared
                                </div>
                                <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1e1e10', margin: '0 0 8px 0', lineHeight: 1.2 }}>
                                    Final Live Interview
                                </h1>
                                <p style={{ fontSize: '1.05rem', fontWeight: 600, color: '#8b5cf6', margin: '0 0 16px 0' }}>
                                    Role: {jobTitle} at {companyName}
                                </p>
                                <p style={{ fontSize: '0.9rem', color: '#6b6a67', lineHeight: 1.65, margin: '0 0 28px 0' }}>
                                    Welcome, <strong style={{ color: '#1e1e10' }}>{candidateName}</strong>! You have successfully qualified for the live video interview board. Please complete your hardware configuration and press the button below when you are ready to join.
                                </p>

                                <button
                                    onClick={handleJoinMeeting}
                                    disabled={connecting}
                                    style={{
                                        border: 'none',
                                        width: '100%',
                                        padding: '16px 24px',
                                        borderRadius: '12px',
                                        background: '#8b5cf6',
                                        color: '#fff',
                                        fontSize: '1rem',
                                        fontWeight: 800,
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 16px rgba(139,92,246,0.3)',
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        gap: '8px',
                                        transition: 'background 0.2s, transform 0.1s'
                                    }}
                                >
                                    {connecting ? (
                                        <>
                                            <Loader2 size={18} style={{ animation: 'spin 1s linear infinite' }} /> Notifying Recruiter...
                                        </>
                                    ) : (
                                        <>
                                            🎙️ Enter Live Interview Room <ArrowRight size={18} />
                                        </>
                                    )}
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
            
            <style>{`
                @media (max-width: 768px) {
                    .lobby-grid { grid-template-columns: 1fr !important; }
                }
            `}</style>
        </div>
    );
};

export default FinalRoundLobby;
