import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * useProctoring — Client-side real-time proctoring hook.
 * 
 * Detects:
 *  1. Mobile phones in the camera feed (COCO-SSD)
 *  2. Multiple persons / faces (face-api.js)
 *  3. Sustained external audio anomalies (Web Audio API)
 *
 * All inference runs in the browser. No video data leaves the client.
 *
 * @param {Object} options
 * @param {Function} options.onViolation - Callback fired on each violation: ({ type, timestamp, confidence }) => void
 * @returns {Object} Proctoring state and controls
 */
const useProctoring = ({ onViolation } = {}) => {
    const videoRef = useRef(null);
    const canvasRef = useRef(null);
    const streamRef = useRef(null);
    const detectionLoopRef = useRef(null);
    const audioContextRef = useRef(null);
    const analyserRef = useRef(null);
    const audioLoopRef = useRef(null);
    const cocoModelRef = useRef(null);
    const faceapiRef = useRef(null);
    const multiFaceCountRef = useRef(0); // consecutive frames with >1 face
    const noFaceCountRef = useRef(0); // consecutive frames with 0 faces
    const lastExpressionLogRef = useRef(0); // throttle expression logging
    const audioSpikeStartRef = useRef(null); // timestamp when sustained spike began
    const isRunningRef = useRef(false);

    const [isModelLoading, setIsModelLoading] = useState(true);
    const [modelError, setModelError] = useState(null);
    const [cameraReady, setCameraReady] = useState(false);
    const [proctorViolations, setProctorViolations] = useState([]);
    const [latestAlert, setLatestAlert] = useState(null);

    const [cameraStream, setCameraStream] = useState(null);

    // Clear latest alert after 5 seconds
    useEffect(() => {
        if (!latestAlert) return;
        const timeout = setTimeout(() => setLatestAlert(null), 5000);
        return () => clearTimeout(timeout);
    }, [latestAlert]);

    /**
     * Fire a violation event
     */
    const fireViolation = useCallback((type, confidence = null) => {
        const violation = { type, timestamp: new Date(), confidence };
        setProctorViolations(prev => [...prev, violation]);
        setLatestAlert(violation);
        if (onViolation) onViolation(violation);
    }, [onViolation]);

    /**
     * Initialize camera stream and attach to video element
     */
    const initCamera = useCallback(async () => {
        if (streamRef.current) return true; // Already initialized

        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                video: { width: 320, height: 240, facingMode: 'user' },
                audio: true
            });
            streamRef.current = stream;
            setCameraStream(stream);

            // Setup audio analysis
            const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            const source = audioCtx.createMediaStreamSource(stream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 512;
            analyser.smoothingTimeConstant = 0.8;
            source.connect(analyser);
            audioContextRef.current = audioCtx;
            analyserRef.current = analyser;

            setCameraReady(true);
            return true;
        } catch (err) {
            console.error('Camera init failed:', err);
            setModelError('Camera access denied. Please allow camera and microphone permissions.');
            setCameraReady(false);
            return false;
        }
    }, []);

    /**
     * Load ML models (COCO-SSD + face-api.js)
     */
    const loadModels = useCallback(async () => {
        setIsModelLoading(true);
        setModelError(null);

        try {
            // 1. TensorFlow.js backend MUST initialize first
            await import('@tensorflow/tfjs');

            // 2. Then load COCO-SSD and face-api.js
            const [cocoSsd, faceapi] = await Promise.all([
                import('@tensorflow-models/coco-ssd'),
                import('face-api.js')
            ]);

            // 3. Load COCO-SSD object detection model
            const model = await cocoSsd.load({ base: 'lite_mobilenet_v2' });
            cocoModelRef.current = model;

            // 4. Load face-api.js TinyFaceDetector and FaceExpressionNet weights from the correct CDN
            const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models/';
            await Promise.all([
                faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
                faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
            ]);
            faceapiRef.current = faceapi;

            setIsModelLoading(false);
            return true;
        } catch (err) {
            console.error('Model loading failed:', err);
            setModelError('Failed to load proctoring models. Please refresh and try again.');
            setIsModelLoading(false);
            return false;
        }
    }, []);

    /**
     * Run object + face detection on current video frame
     */
    const runDetectionFrame = useCallback(async () => {
        console.log('[Proctoring] runDetectionFrame tick:', {
            hasVideoRef: !!videoRef.current,
            hasCocoModel: !!cocoModelRef.current,
            readyState: videoRef.current ? videoRef.current.readyState : null
        });

        if (!videoRef.current || !cocoModelRef.current) return;
        if (videoRef.current.readyState < 2) return; // not enough data

        const video = videoRef.current;

        try {
            // 1. Phone detection via COCO-SSD
            const predictions = await cocoModelRef.current.detect(video);
            console.log('[Proctoring] COCO-SSD predictions:', predictions);
            const phoneDetection = predictions.find(
                p => p.class === 'cell phone' && p.score > 0.6
            );
            if (phoneDetection) {
                fireViolation('phone_detected', phoneDetection.score);
            }

            // 2. Face count & Expressions via face-api.js (use cached module ref)
            const faceapi = faceapiRef.current;
            if (faceapi) {
                const detections = await faceapi.detectAllFaces(
                    video,
                    new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.5 })
                ).withFaceExpressions();

                if (detections.length === 0) {
                    noFaceCountRef.current += 1;
                    multiFaceCountRef.current = 0;
                    // Fire after ~6 seconds of no face
                    if (noFaceCountRef.current >= 3) {
                        fireViolation('no_face_detected');
                        noFaceCountRef.current = 0;
                    }
                } else if (detections.length > 1) {
                    multiFaceCountRef.current += 1;
                    noFaceCountRef.current = 0;
                    // Fire after ~6 seconds of multiple faces
                    if (multiFaceCountRef.current >= 3) {
                        fireViolation('multiple_persons', detections.length);
                        multiFaceCountRef.current = 0;
                    }
                } else {
                    multiFaceCountRef.current = 0;
                    noFaceCountRef.current = 0;

                    // Analyze expressions for the single face
                    const expressions = detections[0].expressions;
                    // Find the dominant expression
                    const dominant = Object.keys(expressions).reduce((a, b) => expressions[a] > expressions[b] ? a : b);
                    
                    // If dominant expression suggests stress/nervousness and it hasn't been logged in the last 30 seconds
                    if (['fearful', 'sad', 'disgusted', 'surprised'].includes(dominant)) {
                        const now = Date.now();
                        if (now - lastExpressionLogRef.current > 30000) { // 30 sec throttle
                            fireViolation('nervousness_detected', expressions[dominant]);
                            lastExpressionLogRef.current = now;
                        }
                    }
                }
            }
        } catch (err) {
            console.error('Detection frame error:', err);
        }
    }, [fireViolation]);

    /**
     * Audio monitoring: detect sustained volume spikes (external sound / talking)
     */
    const runAudioAnalysis = useCallback(() => {
        if (!analyserRef.current) return;

        const analyser = analyserRef.current;
        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteTimeDomainData(dataArray);

        // Calculate RMS volume
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
            const val = (dataArray[i] - 128) / 128;
            sum += val * val;
        }
        const rms = Math.sqrt(sum / dataArray.length);

        // Threshold: RMS > 0.15 is a notable volume spike (ambient speech, external noise)
        const VOLUME_THRESHOLD = 0.15;
        const SUSTAINED_MS = 3000; // must be sustained for 3 seconds

        if (rms > VOLUME_THRESHOLD) {
            if (!audioSpikeStartRef.current) {
                audioSpikeStartRef.current = Date.now();
            } else if (Date.now() - audioSpikeStartRef.current > SUSTAINED_MS) {
                fireViolation('audio_anomaly', rms);
                audioSpikeStartRef.current = null; // reset after firing, cooldown via latestAlert
            }
        } else {
            audioSpikeStartRef.current = null;
        }
    }, [fireViolation]);

    /**
     * Start the proctoring detection loops
     */
    const startProctoring = useCallback(() => {
        if (isRunningRef.current) return;
        isRunningRef.current = true;

        // Vision detection loop: every 2 seconds
        detectionLoopRef.current = setInterval(() => {
            runDetectionFrame();
        }, 2000);

        // Audio analysis loop: every 200ms
        audioLoopRef.current = setInterval(() => {
            runAudioAnalysis();
        }, 200);
    }, [runDetectionFrame, runAudioAnalysis]);

    /**
     * Stop the proctoring detection loops without killing the camera stream
     */
    const stopProctoring = useCallback(() => {
        isRunningRef.current = false;

        if (detectionLoopRef.current) {
            clearInterval(detectionLoopRef.current);
            detectionLoopRef.current = null;
        }
        if (audioLoopRef.current) {
            clearInterval(audioLoopRef.current);
            audioLoopRef.current = null;
        }
    }, []);

    /**
     * Completely stop the camera/mic streams and audio context
     */
    const stopCamera = useCallback(() => {
        if (audioContextRef.current) {
            audioContextRef.current.close().catch(() => { });
            audioContextRef.current = null;
        }
        if (streamRef.current) {
            streamRef.current.getTracks().forEach(track => track.stop());
            streamRef.current = null;
            setCameraStream(null);
        }
    }, []);

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopProctoring();
            stopCamera();
        };
    }, [stopProctoring, stopCamera]);

    return {
        videoRef,
        cameraStream,
        isModelLoading,
        modelError,
        cameraReady,
        proctorViolations,
        latestAlert,
        initCamera,
        loadModels,
        startProctoring,
        stopProctoring,
        stopCamera
    };
};

export default useProctoring;
