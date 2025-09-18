import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Play, Pause, Square, Plus, Trash2, Music, Timer, Zap, Upload, AudioLines } from 'lucide-react';
import toast, { Toaster } from "react-hot-toast";


// Custom smooth blinking animation for Playing label
const playingBlinkStyle = `
@keyframes playing-blink {
    0% { opacity: 1; }
    25% { opacity: 0.7; }
    50% { opacity: 0.3; }
    75% { opacity: 0.7; }
    100% { opacity: 1; }
}
.playing-blink {
    animation: playing-blink 2.2s cubic-bezier(0.45,0,0.55,1) infinite;
    transition: opacity 0.5s;
}
`;

// Inject style into document head (only once)
if (typeof document !== 'undefined' && !document.getElementById('playing-blink-style')) {
    const style = document.createElement('style');
    style.id = 'playing-blink-style';
    style.innerHTML = playingBlinkStyle;
    document.head.appendChild(style);
}

// Main App component
const BeatsBPM = () => {
    // Update BPM for all aerobicDance segments
    const updateAerobicBpm = (newBpm) => {
        setRoutine(prevRoutine => prevRoutine.map(seg =>
            seg.type === 'aerobicDance' ? { ...seg, bpm: newBpm } : seg
        ));
    };
    // --- Data State (In-Memory Storage) ---
    const [routine, setRoutine] = useState([]);
    const [audioFiles, setAudioFiles] = useState({
        aerobicDance: null,
        secondStyle: null,
    });
    
    // --- New State for Toggles ---
    const [useMetronome, setUseMetronome] = useState({
        aerobicDance: true,
        secondStyle: true,
    });

    // --- UI and Playback State ---
    const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
    const [isRoutinePlaying, setIsRoutinePlaying] = useState(false);
    const [currentBpm, setCurrentBpm] = useState(0);
    const [currentBeat, setCurrentBeat] = useState(0);
    const [totalBeats, setTotalBeats] = useState(0);
    const [segmentLabel, setSegmentLabel] = useState('');
    const [elapsedTime, setElapsedTime] = useState(0);
    const [totalProgress, setTotalProgress] = useState(0);
    const [activeProgressBarColor, setActiveProgressBarColor] = useState('bg-blue-300');
    
    // --- Refs for Playback ---
    const animationFrameRef = useRef(null);
    const audioContextRef = useRef(null);
    const startTimeRef = useRef(null);
    const beatCounterRef = useRef(-1);
    const segmentStartTimeRef = useRef(0);
    const audioBuffersRef = useRef({});
    const aerobicAudioSourceRef = useRef(null);
    const secondStyleAudioSourceRef = useRef(null);
    const aerobicPlaybackTimeRef = useRef(0);
    const aerobicAudioLastStoppedAtRef = useRef(0);
    const lastAerobicSegmentEndTimeRef = useRef(0);


    // --- Constants ---
    const TARGET_DURATION_MS = 85000; // 1m 25s
    const DEFAULT_AEROBIC_BPM = 152;
    const MIN_AEROBIC_BPM = 150;
    const MAX_AEROBIC_BPM = 155;
    const DEFAULT_SECOND_STYLE_BPM = 130;

    // --- Message handling ---
    const showMessage = useCallback((text, type = 'info') => {
        switch (type) {
            case 'success':
                toast.success(text);
                break;
            case 'error':
                toast.error(text);
                break;
            default:
                toast(text);
                break;
        }
    }, []);

    // --- Initialize default routine ---
    useEffect(() => {
        const defaultRoutine = [
            { type: 'aerobicDance', bpm: DEFAULT_AEROBIC_BPM, duration: 0 },
            { type: 'aerobicDance', bpm: DEFAULT_AEROBIC_BPM, duration: 0 }
        ];
        setRoutine(defaultRoutine);
    }, []);

    // --- Audio File Handling ---
    const handleFileChange = useCallback(async (event, type) => {
        const file = event.target.files[0];
        if (!file) return;

        if (file.type !== 'audio/mpeg' && file.type !== 'audio/wav' && file.type !== 'audio/x-wav') {
            showMessage("Please upload a valid MP3 or WAV audio file.", 'error');
            return;
        }

        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                if (!audioContextRef.current) {
                    initializeAudioContext();
                }
                const arrayBuffer = e.target.result;
                const audioBuffer = await audioContextRef.current.decodeAudioData(arrayBuffer);
                
                audioBuffersRef.current = {
                    ...audioBuffersRef.current,
                    [type]: audioBuffer,
                };
                setAudioFiles(prev => ({ ...prev, [type]: file }));
                showMessage(`${file.name} loaded successfully for ${type === 'aerobicDance' ? 'Aerobic' : 'Second Style'}.`, 'success');
                setUseMetronome(prev => ({ ...prev, [type]: false }));
            } catch (error) {
                console.error('Error decoding audio data:', error);
                showMessage("Failed to load audio file. Please try another one.", 'error');
                setAudioFiles(prev => ({ ...prev, [type]: null }));
            }
        };
        reader.readAsArrayBuffer(file);
    }, [showMessage]);

    // --- Routine Operations ---
    const addSecondStyleSegment = useCallback((bpm, beatCount) => {
        let newRoutine = [...routine];
        const existingSecondStyleIndex = newRoutine.findIndex(s => s.type === 'secondStyle');

        if (existingSecondStyleIndex !== -1) {
            const newRoutine = routine.map(segment => 
                segment.type === 'secondStyle' 
                    ? { ...segment, bpm: bpm, beatCount: beatCount } 
                    : segment
            );
            setRoutine(newRoutine);
            showMessage('Second Style segment updated!', 'success');
        } else {
            const newSegment = { type: 'secondStyle', bpm, beatCount };
            if (newRoutine.length < 2) {
                newRoutine = [
                    { type: 'aerobicDance', bpm: DEFAULT_AEROBIC_BPM, duration: 0 },
                    { type: 'aerobicDance', bpm: DEFAULT_AEROBIC_BPM, duration: 0 }
                ];
            }
            newRoutine.splice(newRoutine.length - 1, 0, newSegment);
            setRoutine(newRoutine);
            showMessage('Second Style segment added!', 'success');
        }
    }, [routine, showMessage]);

    const deleteSecondStyleSegment = useCallback((index) => {
        const newRoutine = routine.filter((_, i) => i !== index);
        setRoutine(newRoutine);
    }, [routine, showMessage]);

    // --- SegmentCard UI Component ---
    // (Removed duplicate definition)
    // SegmentCard function should be defined here, not as a JSX fragment.
    // ...existing code...

    // --- Duration Calculations (Fixed Logic) ---
    const { totalRoutineDuration, segmentDurations } = useMemo(() => {
        const secondStyleTotalDuration = routine
            .filter(s => s.type === 'secondStyle')
            .reduce((sum, s) => sum + (s.beatCount / s.bpm) * 60, 0);
        
        const targetDurationSeconds = TARGET_DURATION_MS / 1000;
        const remainingTimeForAerobic = Math.max(0, targetDurationSeconds - secondStyleTotalDuration);
        const aerobicSegmentCount = routine.filter(s => s.type === 'aerobicDance').length;
        const aerobicSegmentDuration = aerobicSegmentCount > 0 ? remainingTimeForAerobic / aerobicSegmentCount : 0;
        const totalRoutineDuration = secondStyleTotalDuration + (aerobicSegmentDuration * aerobicSegmentCount);
        
        const segmentDurations = routine.map(segment => 
            segment.type === 'aerobicDance' 
                ? aerobicSegmentDuration 
                : (segment.beatCount / segment.bpm) * 60
        );
        return { totalRoutineDuration, segmentDurations };
    }, [routine]);
    useEffect(() => {
        const currentSegment = routine[currentSegmentIndex];
        if (currentSegment) {
            setActiveProgressBarColor(currentSegment.type === 'aerobicDance' ? 'bg-blue-300' : 'bg-red-300');
        }
    }, [currentSegmentIndex, routine]);

    // --- Audio Functions ---
    const initializeAudioContext = useCallback(() => {
        if (!audioContextRef.current) {
            try {
                audioContextRef.current = new (window.AudioContext || window.webkitAudioContext)();
            } catch (error) {
                showMessage('Audio not supported', 'error'); return false;
            }
        }
        if (audioContextRef.current.state === 'suspended') {
            audioContextRef.current.resume().catch(e => console.error("Failed to resume AudioContext", e));
        }
        return true;
    }, [showMessage]);

    const playMetronome = useCallback((segmentType, isFirstBeat) => {
        if (!audioContextRef.current || audioContextRef.current.state !== 'running') {
            console.warn("AudioContext not running, skipping metronome.");
            return;
        }
        try {
            const now = audioContextRef.current.currentTime;
            const oscillator = audioContextRef.current.createOscillator();
            const gainNode = audioContextRef.current.createGain();
            oscillator.connect(gainNode);
            gainNode.connect(audioContextRef.current.destination);
            oscillator.type = 'sine';
            if (segmentType === 'secondStyle') oscillator.frequency.setValueAtTime(isFirstBeat ? 523 : 349, now);
            else oscillator.frequency.setValueAtTime(isFirstBeat ? 880 : 659, now);
            gainNode.gain.setValueAtTime(0.2, now);
            gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
            oscillator.start(now);
            oscillator.stop(now + 0.2);
        } catch (error) { console.error('Error playing beat:', error); }
    }, []);
    
    // This function now takes an offset and a duration
    const playAerobicMusic = useCallback((offset, duration) => {
        const audioContext = audioContextRef.current;
        const audioBuffer = audioBuffersRef.current.aerobicDance;
        if (!audioContext || !audioBuffer) return;

        // Create a new source node every time
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);

        // Start from the calculated offset
        source.start(audioContext.currentTime, offset, duration);
        aerobicAudioSourceRef.current = source;
    }, []);
    
    // This function now takes an offset and a duration
    const playSecondStyleMusic = useCallback((offset, duration) => {
        const audioContext = audioContextRef.current;
        const audioBuffer = audioBuffersRef.current.secondStyle;
        if (!audioContext || !audioBuffer) return;

        // Create a new source node every time
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        
        source.start(audioContext.currentTime, offset, duration);
        secondStyleAudioSourceRef.current = source;
    }, []);

    const stopRoutine = useCallback(() => {
        setIsRoutinePlaying(false);
        if (animationFrameRef.current) {
            cancelAnimationFrame(animationFrameRef.current);
            animationFrameRef.current = null;
        }
        if (aerobicAudioSourceRef.current) {
            aerobicAudioSourceRef.current.stop();
            aerobicAudioSourceRef.current = null;
        }
        if (secondStyleAudioSourceRef.current) {
            secondStyleAudioSourceRef.current.stop();
            secondStyleAudioSourceRef.current = null;
        }
        if (audioContextRef.current) {
            audioContextRef.current.suspend();
        }
        startTimeRef.current = null;
        setCurrentBeat(0);
        setTotalBeats(0); 
        setCurrentBpm(0);
        setSegmentLabel('');
        setElapsedTime(0);
        setTotalProgress(0);
        setCurrentSegmentIndex(0);
        segmentStartTimeRef.current = 0;
        // Removed routine stopped toast to avoid middle notification
    }, []);

    // --- Playback Logic ---
    const startRoutine = useCallback(() => {
        if (routine.length < 2 || totalRoutineDuration <= 0) {
            showMessage("Routine is empty or has zero duration.", 'error');
            return;
        }
        if (!initializeAudioContext()) return;
        if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);

        setIsRoutinePlaying(true);
        setCurrentSegmentIndex(0);
        setElapsedTime(0);
        setTotalProgress(0);
        setCurrentBeat(0);
        setCurrentBpm(routine[0]?.bpm || 0);
        setSegmentLabel(routine[0]?.type === 'aerobicDance' ? 'Aerobic Dance' : 'Second Style');
        
        // Reset playback time tracking
        aerobicPlaybackTimeRef.current = 0;
        
        startTimeRef.current = performance.now();
        beatCounterRef.current = -1;
        segmentStartTimeRef.current = 0;
        
        const segmentEndTimes = [];
        let cumulativeTime = 0;
        segmentDurations.forEach(duration => {
            cumulativeTime += duration;
            segmentEndTimes.push(cumulativeTime);
        });
        
        let currentSegmentIdx = 0;
        
        // Start the first segment's audio if applicable
        const firstSegment = routine[0];
        if (firstSegment.type === 'aerobicDance' && !useMetronome.aerobicDance && audioBuffersRef.current.aerobicDance) {
            playAerobicMusic(0, segmentDurations[0]);
        } else if (firstSegment.type === 'secondStyle' && !useMetronome.secondStyle && audioBuffersRef.current.secondStyle) {
            playSecondStyleMusic(0, segmentDurations[0]);
        }

        const animate = (timestamp) => {
            if (!startTimeRef.current) return;
            const totalElapsedMs = timestamp - startTimeRef.current;
            const totalElapsedSeconds = totalElapsedMs / 1000;
            
            setElapsedTime(Math.floor(totalElapsedSeconds));
            if (totalRoutineDuration > 0) {
                setTotalProgress((totalElapsedSeconds / totalRoutineDuration) * 100);
            }
            
            if (totalElapsedSeconds >= totalRoutineDuration) {
                stopRoutine();
                // Removed routine completed toast to avoid middle notification
                setTotalProgress(100);
                return;
            }
            
            const previousSegmentIdx = currentSegmentIdx;
            let newSegmentIndex = segmentEndTimes.findIndex(time => totalElapsedSeconds < time);
            if (newSegmentIndex === -1) newSegmentIndex = routine.length - 1;
            
            if (newSegmentIndex !== previousSegmentIdx) {
                const prevSegment = routine[previousSegmentIdx];
                const newSegment = routine[newSegmentIndex];
            
                // Stop the previous audio source and update playback time
                if (prevSegment.type === 'aerobicDance') {
                    if (aerobicAudioSourceRef.current) {
                        aerobicAudioSourceRef.current.stop();
                        aerobicAudioSourceRef.current = null;
                        const segmentDuration = segmentDurations[previousSegmentIdx];
                        aerobicPlaybackTimeRef.current = (aerobicPlaybackTimeRef.current + segmentDuration) % audioBuffersRef.current.aerobicDance.duration;
                    }
                } else if (prevSegment.type === 'secondStyle') {
                    if (secondStyleAudioSourceRef.current) {
                        secondStyleAudioSourceRef.current.stop();
                        secondStyleAudioSourceRef.current = null;
                    }
                }
            
                // Start the new audio source
                if (newSegment.type === 'aerobicDance' && !useMetronome.aerobicDance && audioBuffersRef.current.aerobicDance) {
                    const audioBuffer = audioBuffersRef.current.aerobicDance;
                    const offset = aerobicPlaybackTimeRef.current;
                    const duration = segmentDurations[newSegmentIndex];
                    playAerobicMusic(offset, duration);
                } else if (newSegment.type === 'secondStyle' && !useMetronome.secondStyle && audioBuffersRef.current.secondStyle) {
                    const duration = segmentDurations[newSegmentIndex];
                    playSecondStyleMusic(0, duration);
                }

                currentSegmentIdx = newSegmentIndex;
                setCurrentSegmentIndex(currentSegmentIdx);
                beatCounterRef.current = -1;
                segmentStartTimeRef.current = totalElapsedSeconds;
            }
            
            const segment = routine[currentSegmentIdx];
            if (segment) {
                setCurrentBpm(segment.bpm);
                setSegmentLabel(segment.type === 'aerobicDance' ? 'Aerobic Dance' : 'Second Style');
                
                const segmentElapsed = totalElapsedSeconds - segmentStartTimeRef.current;
                const beatDurationSeconds = 60 / segment.bpm;
                const theoreticalBeat = Math.floor(segmentElapsed / beatDurationSeconds);
                
                if (theoreticalBeat > beatCounterRef.current) {
                    beatCounterRef.current = theoreticalBeat;
                    const isFirstBeatInSegment = theoreticalBeat === 0;
                    const currentBeatInCycle = (theoreticalBeat % 8) + 1;
                    setCurrentBeat(currentBeatInCycle);

                    if (segment.type === 'secondStyle') {
                        setTotalBeats(theoreticalBeat + 1);
                    } else {
                        setTotalBeats(0);
                    }
                    
                    if (useMetronome[segment.type]) {
                        playMetronome(segment.type, currentBeatInCycle === 1);
                    }
                }
            }
            animationFrameRef.current = requestAnimationFrame(animate);
        };
        animationFrameRef.current = requestAnimationFrame(animate);
    }, [routine, showMessage, initializeAudioContext, totalRoutineDuration, segmentDurations, stopRoutine, useMetronome, playMetronome, playAerobicMusic, playSecondStyleMusic]);

    useEffect(() => {
        return () => {
            if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
            if (audioContextRef.current) audioContextRef.current.close();
        };
    }, []);

    const formatTime = (seconds) => {
        const min = Math.floor(seconds / 60);
        const sec = seconds % 60;
        return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
    };

    // --- UI Components ---
    const SegmentCard = ({ segment, index, onDelete, isActive }) => {
    const isAerobic = segment.type === 'aerobicDance';
        const isPlaying = isRoutinePlaying && isActive;
        const duration = segmentDurations[index];

        return (
            <div className={`relative w-40 flex flex-col items-center p-4 rounded-xl shadow-lg m-2 transition-all duration-300 overflow-hidden ${
                isAerobic ? 'bg-blue-600 border-2 border-blue-300' : 'bg-red-600 border-2 border-red-300'
            } ${
                isPlaying ? 'ring-4 ring-yellow-400 scale-110 shadow-2xl' : 'hover:scale-105 hover:shadow-xl'
            }`}>
                {/* Playing label when active, now with icon and improved style */}
                {isPlaying && (
                    <div className="w-full flex justify-center mt-1 mb-3">
                        <span className="flex items-center gap-1 bg-yellow-300 text-yellow-900 text-xs font-bold px-2 py-0.5 rounded-full shadow border border-yellow-500 tracking-wide drop-shadow-sm playing-blink" style={{letterSpacing: '0.03em'}}>
                            <Play className="w-3 h-3 text-yellow-900" />
                            Playing
                        </span>
                    </div>
                )}
                <div className="w-full">
                    <div className="flex items-center justify-between w-full mb-2">
                        <div className="flex items-center">
                            {isAerobic ? <Music className="w-4 h-4 text-white mr-1" /> : <Zap className="w-4 h-4 text-white mr-1" />}
                            <span className="text-xs font-bold text-white">{isAerobic ? 'Aerobic Dance' : 'Second Style'}</span>
                        </div>
                        {!isAerobic && (
                            <button className="text-red-300 hover:text-white hover:bg-red-700 p-1 rounded-full transition-colors" onClick={onDelete} title="Delete segment">
                                <Trash2 className="w-3 h-3" />
                            </button>
                        )}
                    </div>
                    <div className="text-2xl font-black text-white mb-1">{segment.bpm}</div>
                    <div className="text-xs font-semibold text-white mb-2">BPM</div>
                    <div className="text-center">
                        <div className="flex items-center justify-center mb-1">
                            <Timer className="w-3 h-3 text-white mr-1" />
                            <span className="text-sm font-bold text-white">{duration.toFixed(1)}s</span>
                        </div>
                        {!isAerobic && <div className="text-xs text-white">{segment.beatCount} beats</div>}
                    </div>
                </div>
            </div>
        );
    };

    const AddSegmentForm = () => {
        const existingSecondStyle = routine.find(s => s.type === 'secondStyle');
        const [bpm, setBpm] = useState(existingSecondStyle?.bpm || DEFAULT_SECOND_STYLE_BPM);
        const [beatCount, setBeatCount] = useState(existingSecondStyle?.beatCount || 32);
    
        // Update local state when the routine changes (if a second style segment exists)
        useEffect(() => {
            if (existingSecondStyle) {
                setBpm(existingSecondStyle.bpm);
                setBeatCount(existingSecondStyle.beatCount);
            }
        }, [existingSecondStyle]);

        const beatDuration = useMemo(() => 
            (bpm > 0 && beatCount > 0) ? ((beatCount / bpm) * 60).toFixed(1) : '0'
        , [bpm, beatCount]);

        const handleSubmit = (e) => {
            e.preventDefault();
            if (bpm < 60 || bpm > 200) {
                showMessage('BPM should be between 60 and 200', 'error');
                return;
            }
            if (beatCount < 32 || beatCount > 64) {
                showMessage('Beat count should be between 32 and 64', 'error');
                return;
            }
            addSecondStyleSegment(Number(bpm), Number(beatCount));
        };

        return (
            <div className="bg-gradient-to-br from-red-50 to-orange-50 p-4 rounded-xl border-2 border-red-200 shadow-lg">
                <div className="flex items-center mb-3">
                    <Plus className="w-5 h-5 text-red-600 mr-2" />
                    <h3 className="text-lg font-bold text-red-800">
                        {existingSecondStyle ? 'Update Second Style' : 'Add Second Style'}
                    </h3>
                </div>
                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className="text-sm font-semibold text-gray-700 flex items-center mb-1"><Music className="w-3 h-3 mr-1" />BPM:</label>
                            <input type="number" value={bpm} onChange={(e) => setBpm(parseInt(e.target.value, 10) || 60)} min="60" max="200" className="w-full p-2 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 text-center font-bold" />
                        </div>
                        <div>
                            <label className="text-sm font-semibold text-gray-700 flex items-center mb-1"><Timer className="w-3 h-3 mr-1" />Beats:</label>
                            <input type="number" value={beatCount} onChange={(e) => setBeatCount(parseInt(e.target.value, 10) || 32)} min="32" max="64" className="w-full p-2 border-2 border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400 text-center font-bold" />
                        </div>
                    </div>
                    <div className="text-center p-2 bg-white rounded-lg border border-red-200">
                        <div className="text-xs text-gray-600">Calculated Duration:</div>
                        <div className="text-lg font-bold text-red-600">{beatDuration}s</div>
                    </div>

                    {/* Integrated Audio Controls for Second Style */}
                    <div className="space-y-3 bg-red-100 p-3 rounded-lg border-2 border-red-300">
                         {/* File Upload Section */}
                        <div className="mb-2">
                            <label htmlFor={`audio-upload-secondStyle`} className="flex items-center justify-center w-full px-4 py-2 text-sm text-white font-semibold rounded-lg bg-gray-500 hover:bg-gray-600 cursor-pointer transition-colors">
                                <Upload className="w-4 h-4 mr-2" />
                                {audioFiles.secondStyle ? `Change Audio: ${audioFiles.secondStyle.name}` : 'Upload Audio File (.mp3/.wav)'}
                            </label>
                            <input 
                                type="file" 
                                id={`audio-upload-secondStyle`} 
                                accept=".mp3,.wav" 
                                onChange={(e) => handleFileChange(e, 'secondStyle')} 
                                className="hidden" 
                            />
                        </div>
                        
                        {/* Metronome Toggle */}
                        <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-200">
                            <div className="flex items-center">
                                <AudioLines className="w-4 h-4 text-gray-600 mr-2" />
                                <span className="text-sm font-semibold text-gray-700">Use Metronome</span>
                            </div>
                            <label className="relative inline-flex items-center cursor-pointer">
                                <input 
                                    type="checkbox" 
                                    checked={useMetronome.secondStyle} 
                                    onChange={() => setUseMetronome(prev => ({ ...prev, secondStyle: !prev.secondStyle }))} 
                                    className="sr-only peer" 
                                />
                                <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-red-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-red-600"></div>
                            </label>
                        </div>
                    </div>
                    <button type="submit" className="w-full flex items-center justify-center py-2 px-4 rounded-lg text-white font-bold bg-gradient-to-r from-red-500 to-orange-500 hover:from-red-600 hover:to-orange-600 transition-all duration-200 transform hover:scale-105 shadow-lg">
                        <Plus className="w-4 h-4 mr-2" />
                        {existingSecondStyle ? 'Update Segment' : 'Add Segment'}
                    </button>
                </form>
            </div>
        );
    };

    const { aerobicTotalDuration, secondStyleTotalDuration } = useMemo(() => {
        let aerobic = 0;
        let second = 0;
        routine.forEach((seg, i) => {
            if (seg.type === 'aerobicDance') aerobic += segmentDurations[i];
            else second += segmentDurations[i];
        });
        return { aerobicTotalDuration: aerobic, secondStyleTotalDuration: second };
    }, [routine, segmentDurations]);
    
    // New `useMemo` for calculating routine summary
    const routineSummary = useMemo(() => {
        const aerobicSegments = routine.filter(s => s.type === 'aerobicDance').length;
        const secondStyleSegments = routine.filter(s => s.type === 'secondStyle').length;
        return { aerobicSegments, secondStyleSegments };
    }, [routine]);

    return (
        <div className="bg-gradient-to-br from-blue-50 to-purple-50 min-h-screen p-4 font-sans">
            <div className="container max-w-7xl mx-auto">
                <header className="text-center mb-6 flex flex-col items-center">
                    <img src="/src/MAFA.png" alt="MAFA Logo" className="w-24 h-24 mb-2 drop-shadow-lg" />
                    <h1 className="text-4xl font-bold mb-2 text-black">Aerobic Dance Music Simulation</h1>
                    <p className="text-lg text-black">Design and simulate your aerobic dance routine with music and timing.</p>
                </header>

                <main className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                    <div className="xl:col-span-2">
                        <section className="bg-white rounded-2xl shadow-xl p-6 mb-6 border border-gray-200">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                                 <div className="text-center">
                                     <div className="text-sm font-semibold text-gray-500 mb-1">Time Elapsed</div>
                                     <div className="text-4xl font-black text-blue-600 mb-2 font-mono">{formatTime(elapsedTime)}</div>
                                     <div className="mb-4">
                                         <div className="flex justify-between text-xs text-gray-600 mb-1">
                                             <span>Progress</span>
                                             <span>{totalProgress.toFixed(1)}%</span>
                                         </div>
                                         <div className="w-full h-3 rounded-full relative shadow-inner overflow-hidden">
                                             <div className={`absolute top-0 left-0 h-full rounded-full transition-colors duration-300 ${activeProgressBarColor}`} 
                                                 style={{ 
                                                     width: `${Math.min(100, Math.max(0, totalProgress))}%`
                                                 }} 
                                             />
                                         </div>
                                     </div>
                                 </div>
                                 <div className="grid grid-cols-3 gap-3">
                                     <div className="bg-gray-50 rounded-xl p-3 text-center"><div className="text-sm font-bold text-gray-600 mb-1">BPM</div><div className="text-2xl font-black text-blue-600">{currentBpm}</div></div>
                                     <div className="bg-gray-50 rounded-xl p-3 text-center">
                                         <div className="text-sm font-bold text-gray-600 mb-1">Beat</div>
                                         <div className={`text-3xl font-black transition-all duration-150 ${currentBeat === 1 ? 'text-red-500 scale-110' : 'text-blue-600'}`}>{currentBeat}</div>
                                         {routine[currentSegmentIndex]?.type === 'secondStyle' && (
                                             <div className="text-sm font-mono text-gray-500 mt-1">{totalBeats}/{routine[currentSegmentIndex].beatCount}</div>
                                         )}
                                     </div>
                                     <div className="bg-gray-50 rounded-xl p-3 text-center">
                                         <div className="text-sm font-bold text-gray-600 mb-1">Type</div>
                                         <div className={`text-lg font-bold transition-colors duration-300 ${routine[currentSegmentIndex]?.type === 'aerobicDance' ? 'text-blue-600' : 'text-red-600'}`}>
                                             {segmentLabel}
                                         </div>
                                     </div>
                                 </div>
                             </div>
                             <div className="flex justify-center mt-4">
                                 {!isRoutinePlaying ? (
                                     <button onClick={startRoutine} className="flex items-center px-6 py-3 rounded-xl text-white font-bold bg-gradient-to-r from-green-500 to-emerald-500 hover:from-green-600 hover:to-emerald-600 transition-transform duration-200 transform hover:scale-105 shadow-lg"><Play className="w-5 h-5 mr-2" />Play Routine</button>
                                 ) : (
                                     <button onClick={stopRoutine} className="flex items-center px-6 py-3 rounded-xl text-white font-bold bg-gradient-to-r from-red-500 to-pink-500 hover:from-red-600 hover:to-pink-600 transition-transform duration-200 transform hover:scale-105 shadow-lg"><Square className="w-5 h-5 mr-2" />Stop</button>
                                 )}
                             </div>
                        </section>
                        <section className="bg-white rounded-2xl shadow-xl p-6 border border-gray-200">
                            <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-2 gap-2">
                                <div className="flex items-center">
                                    <Music className="w-6 h-6 text-blue-600 mr-2" />
                                    <h2 className="text-2xl font-bold text-gray-800">Routine Flow</h2>
                                </div>
                                <div className="flex flex-wrap gap-4 text-sm font-semibold text-gray-700 mt-2 md:mt-0">
                                    <span>Total Duration: <span className="font-bold">{totalRoutineDuration.toFixed(1)}s</span></span>
                                    <span>Segments: <span className="font-bold">{routine.length}</span></span>
                                    <span className="text-blue-700">Aerobic Time: <span className="font-bold">{aerobicTotalDuration.toFixed(1)}s</span></span>
                                    <span className="text-red-700">Second Style: <span className="font-bold">{secondStyleTotalDuration.toFixed(1)}s</span></span>
                                </div>
                            </div>
                            <div className="flex flex-wrap justify-center items-center min-h-[120px]">
                                <div className="mt-8 w-full flex flex-wrap justify-center items-center">
                                    {routine.map((segment, index) => (
                                        <React.Fragment key={index}>
                                            <SegmentCard 
                                                segment={segment}
                                                index={index}
                                                onDelete={() => deleteSecondStyleSegment(index)}
                                                isActive={currentSegmentIndex === index}
                                            />
                                            {index < routine.length - 1 && <div className="w-6 h-1 bg-gray-300 rounded-full mx-1"></div>}
                                        </React.Fragment>
                                    ))}
                                </div>
                            </div>
                        </section>
                    </div>

                    <aside className="xl:col-span-1 space-y-6">
                        <section className="bg-gradient-to-br from-blue-50 to-indigo-50 p-4 rounded-xl border-2 border-blue-200 shadow-lg">
                            <div className="flex items-center mb-3"><Music className="w-5 h-5 text-blue-600 mr-2" /><h3 className="text-lg font-bold text-blue-800">Aerobic BPM</h3></div>
                            <div className="flex flex-col items-center space-y-3">
                                <label className="text-sm font-semibold text-gray-700">BPM ({MIN_AEROBIC_BPM}-{MAX_AEROBIC_BPM}):</label>
                                <div className="flex items-center space-x-3">
                                    <button onClick={() => updateAerobicBpm(Math.max(MIN_AEROBIC_BPM, (routine[0]?.bpm || DEFAULT_AEROBIC_BPM) - 1))} className="w-8 h-8 rounded-full bg-blue-500 text-white font-bold hover:bg-blue-600 transition-colors">-</button>
                                    <input type="number" value={routine[0]?.bpm || ''} onChange={(e) => updateAerobicBpm(parseInt(e.target.value, 10) || DEFAULT_AEROBIC_BPM)} min={MIN_AEROBIC_BPM} max={MAX_AEROBIC_BPM} className="w-20 p-2 text-center border-2 border-blue-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-400 text-lg font-bold" />
                                    <button onClick={() => updateAerobicBpm(Math.min(MAX_AEROBIC_BPM, (routine[0]?.bpm || DEFAULT_AEROBIC_BPM) + 1))} className="w-8 h-8 rounded-full bg-blue-500 text-white font-bold hover:bg-blue-600 transition-colors">+</button>
                                </div>
                            </div>
                            {/* Integrated Audio Controls for Aerobic Dance */}
                            <div className="space-y-3 bg-blue-100 p-3 rounded-lg border-2 border-blue-300 mt-4">
                                {/* File Upload Section */}
                                <div className="mb-2">
                                    <label htmlFor={`audio-upload-aerobicDance`} className="flex items-center justify-center w-full px-4 py-2 text-sm text-white font-semibold rounded-lg bg-gray-500 hover:bg-gray-600 cursor-pointer transition-colors">
                                        <Upload className="w-4 h-4 mr-2" />
                                        {audioFiles.aerobicDance ? `Change Audio: ${audioFiles.aerobicDance.name}` : 'Upload Audio File (.mp3/.wav)'}
                                    </label>
                                    <input 
                                        type="file" 
                                        id={`audio-upload-aerobicDance`} 
                                        accept=".mp3,.wav" 
                                        onChange={(e) => handleFileChange(e, 'aerobicDance')} 
                                        className="hidden" 
                                    />
                                </div>
                                
                                {/* Metronome Toggle */}
                                <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-gray-200">
                                    <div className="flex items-center">
                                        <AudioLines className="w-4 h-4 text-gray-600 mr-2" />
                                        <span className="text-sm font-semibold text-gray-700">Use Metronome</span>
                                    </div>
                                    <label className="relative inline-flex items-center cursor-pointer">
                                        <input 
                                            type="checkbox" 
                                            checked={useMetronome.aerobicDance} 
                                            onChange={() => setUseMetronome(prev => ({ ...prev, aerobicDance: !prev.aerobicDance }))} 
                                            className="sr-only peer" 
                                        />
                                        <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-focus:ring-2 peer-focus:ring-blue-300 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-0.5 after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                    </label>
                                </div>
                            </div>
                        </section>

                        <AddSegmentForm />
                        
                        {/* Routine Summary removed from sidebar */}
                    </aside>
                </main>
            </div>
        </div>
    );
};

export default BeatsBPM;