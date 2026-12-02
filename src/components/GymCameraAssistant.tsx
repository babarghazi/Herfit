import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CameraOff,
  Info,
  Loader2,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { EXERCISE_LIBRARY } from '../data/exerciseLibrary';
import type { CameraExerciseType } from '../types/fitness';
import { ExerciseIllustration } from './ExerciseIllustration';

interface Props {
  initialExercise?: CameraExerciseType;
}

interface Landmark {
  x: number;
  y: number;
  z: number;
  visibility?: number;
}

const SUPPORTED_EXERCISES: Array<{
  type: CameraExerciseType;
  label: string;
  exerciseId: string;
}> = [
  { type: 'squat', label: 'Squats', exerciseId: 'squats' },
  { type: 'lunge', label: 'Lunges', exerciseId: 'walking-lunges' },
  { type: 'pushup', label: 'Push-Ups', exerciseId: 'push-ups' },
  { type: 'plank', label: 'Forearm Plank (Hold)', exerciseId: 'planks' },
  { type: 'glute_bridge', label: 'Glute Bridges', exerciseId: 'glute-bridges' },
  { type: 'shoulder_press', label: 'Shoulder Press', exerciseId: 'shoulder-press' },
];

function calcAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const abX = a.x - b.x;
  const abY = a.y - b.y;
  const cbX = c.x - b.x;
  const cbY = c.y - b.y;
  const dot = abX * cbX + abY * cbY;
  const magAB = Math.hypot(abX, abY);
  const magCB = Math.hypot(cbX, cbY);
  if (magAB === 0 || magCB === 0) return 180;
  const cos = Math.min(1, Math.max(-1, dot / (magAB * magCB)));
  return (Math.acos(cos) * 180) / Math.PI;
}

const POSE_CONNECTIONS: Array<[number, number]> = [
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
  [11, 23],
  [12, 24],
  [23, 24],
  [23, 25],
  [25, 27],
  [24, 26],
  [26, 28],
];

export const GymCameraAssistant: React.FC<Props> = ({ initialExercise = 'squat' }) => {
  const [selectedType, setSelectedType] = useState<CameraExerciseType>(initialExercise);
  const [isRunning, setIsRunning] = useState(false);
  const [isLoadingModel, setIsLoadingModel] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [reps, setReps] = useState(0);
  const [incompleteReps, setIncompleteReps] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [plankAlignedSec, setPlankAlignedSec] = useState(0);
  const [feedback, setFeedback] = useState('Position your full body in frame and press Start Camera.');
  const [currentAngle, setCurrentAngle] = useState<number | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const landmarkerRef = useRef<any>(null);

  // Tracking phase refs for clean loop without stale closures
  const phaseRef = useRef<'up' | 'down' | 'partial'>('up');
  const minAngleSeenRef = useRef<number>(180);
  const lastFrameTimeRef = useRef<number>(0);
  const selectedTypeRef = useRef<CameraExerciseType>(selectedType);
  selectedTypeRef.current = selectedType;

  const activeMeta =
    SUPPORTED_EXERCISES.find((e) => e.type === selectedType) || SUPPORTED_EXERCISES[0];
  const exerciseDetails = EXERCISE_LIBRARY.find((e) => e.id === activeMeta.exerciseId);

  const resetCounters = () => {
    setReps(0);
    setIncompleteReps(0);
    setElapsedSec(0);
    setPlankAlignedSec(0);
    setCurrentAngle(null);
    phaseRef.current = 'up';
    minAngleSeenRef.current = 180;
    setFeedback(isRunning ? 'Tracking active — begin your first rep smoothly.' : 'Ready when you are.');
  };

  const stopCamera = () => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setIsRunning(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Elapsed timer
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => {
      setElapsedSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isRunning]);

  const evaluatePose = (landmarks: Landmark[], nowMs: number) => {
    const type = selectedTypeRef.current;
    // Choose higher-visibility side (left: 11,13,15,23,25,27 | right: 12,14,16,24,26,28)
    const leftVis = (landmarks[23]?.visibility || 0) + (landmarks[25]?.visibility || 0);
    const rightVis = (landmarks[24]?.visibility || 0) + (landmarks[26]?.visibility || 0);
    const useLeft = leftVis >= rightVis;

    const shoulder = landmarks[useLeft ? 11 : 12];
    const elbow = landmarks[useLeft ? 13 : 14];
    const wrist = landmarks[useLeft ? 15 : 16];
    const hip = landmarks[useLeft ? 23 : 24];
    const knee = landmarks[useLeft ? 25 : 26];
    const ankle = landmarks[useLeft ? 27 : 28];

    if (!shoulder || !hip || !knee || !ankle) return;

    const dtSec = lastFrameTimeRef.current ? (nowMs - lastFrameTimeRef.current) / 1000 : 0;
    lastFrameTimeRef.current = nowMs;

    if (type === 'squat' || type === 'lunge') {
      const kneeAngle = Math.round(calcAngle(hip, knee, ankle));
      setCurrentAngle(kneeAngle);
      const depthTarget = type === 'squat' ? 105 : 110;
      const startDescend = 152;
      const standingThreshold = 164;

      if (kneeAngle < startDescend && phaseRef.current === 'up') {
        phaseRef.current = 'partial';
        minAngleSeenRef.current = kneeAngle;
      }

      if (phaseRef.current === 'partial' || phaseRef.current === 'down') {
        minAngleSeenRef.current = Math.min(minAngleSeenRef.current, kneeAngle);
        if (kneeAngle <= depthTarget) {
          phaseRef.current = 'down';
          setFeedback('Great depth — drive through mid-foot to stand!');
        } else {
          setFeedback(
            type === 'squat'
              ? 'Lower hips slightly more toward parallel.'
              : 'Bend both knees smoothly toward 90°.'
          );
        }
      }

      if (kneeAngle >= standingThreshold && phaseRef.current !== 'up') {
        if (phaseRef.current === 'down') {
          setReps((r) => r + 1);
          setFeedback('Clean full rep! Keep chest tall.');
        } else if (minAngleSeenRef.current < 142) {
          setIncompleteReps((inc) => inc + 1);
          setFeedback('Incomplete depth detected — descend a little deeper next rep.');
        }
        phaseRef.current = 'up';
        minAngleSeenRef.current = 180;
      }
      return;
    }

    if (type === 'pushup') {
      if (!elbow || !wrist) return;
      const elbowAngle = Math.round(calcAngle(shoulder, elbow, wrist));
      const bodyLineAngle = Math.round(calcAngle(shoulder, hip, ankle));
      setCurrentAngle(elbowAngle);

      if (bodyLineAngle < 150) {
        setFeedback('Brace core & glutes so hips stay aligned.');
      }

      if (elbowAngle < 150 && phaseRef.current === 'up') {
        phaseRef.current = 'partial';
        minAngleSeenRef.current = elbowAngle;
      }
      if (phaseRef.current === 'partial' || phaseRef.current === 'down') {
        minAngleSeenRef.current = Math.min(minAngleSeenRef.current, elbowAngle);
        if (elbowAngle <= 100) {
          phaseRef.current = 'down';
          setFeedback('Good depth — press smoothly back up!');
        }
      }
      if (elbowAngle >= 162 && phaseRef.current !== 'up') {
        if (phaseRef.current === 'down') {
          setReps((r) => r + 1);
          setFeedback('Strong rep! Keep elbows angled ~45°.');
        } else if (minAngleSeenRef.current < 140) {
          setIncompleteReps((inc) => inc + 1);
          setFeedback('Incomplete push-up — lower chest closer to floor/bench.');
        }
        phaseRef.current = 'up';
        minAngleSeenRef.current = 180;
      }
      return;
    }

    if (type === 'shoulder_press') {
      if (!elbow || !wrist) return;
      const elbowAngle = Math.round(calcAngle(shoulder, elbow, wrist));
      setCurrentAngle(elbowAngle);
      // Bottom position: elbowAngle ~80-100, lockout overhead: >160
      if (elbowAngle <= 105) {
        phaseRef.current = 'down';
        setFeedback('Ready at shoulder height — press smoothly overhead.');
      } else if (elbowAngle >= 162 && phaseRef.current === 'down') {
        setReps((r) => r + 1);
        phaseRef.current = 'up';
        setFeedback('Full overhead lockout! Lower with control.');
      }
      return;
    }

    if (type === 'glute_bridge') {
      const hipAngle = Math.round(calcAngle(shoulder, hip, knee));
      setCurrentAngle(hipAngle);
      if (hipAngle >= 165 && phaseRef.current !== 'up') {
        setReps((r) => r + 1);
        phaseRef.current = 'up';
        setFeedback('Full hip extension — squeeze glutes for 1 second!');
      } else if (hipAngle <= 135) {
        phaseRef.current = 'down';
        setFeedback('Drive through heels to lift hips.');
      }
      return;
    }

    if (type === 'plank') {
      const bodyLine = Math.round(calcAngle(shoulder, hip, ankle));
      setCurrentAngle(bodyLine);
      if (bodyLine >= 162) {
        if (dtSec > 0 && dtSec < 0.5) {
          setPlankAlignedSec((prev) => prev + dtSec);
        }
        setFeedback('Great plank alignment — keep breathing steadily.');
      } else {
        setFeedback('Hips dipping or piked — brace abs and squeeze glutes.');
      }
    }
  };

  const startCamera = async () => {
    setErrorMsg(null);
    setIsLoadingModel(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      streamRef.current = stream;

      if (!landmarkerRef.current) {
        const vision = await import('@mediapipe/tasks-vision');
        const filesetResolver = await vision.FilesetResolver.forVisionTasks(
          'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
        );
        landmarkerRef.current = await vision.PoseLandmarker.createFromOptions(filesetResolver, {
          baseOptions: {
            modelAssetPath:
              'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task',
            delegate: 'GPU',
          },
          runningMode: 'VIDEO',
          numPoses: 1,
        });
      }

      setIsRunning(true);
      setIsLoadingModel(false);
      setFeedback('Stand back so your body is visible in frame.');

      setTimeout(() => {
        const video = videoRef.current;
        if (!video) return;
        video.srcObject = stream;
        video.play().catch(() => {});

        const renderLoop = () => {
          const v = videoRef.current;
          const c = canvasRef.current;
          if (!v || !c || !streamRef.current) return;

          if (v.readyState >= 2) {
            c.width = v.videoWidth || 640;
            c.height = v.videoHeight || 480;
            const ctx = c.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, c.width, c.height);
              ctx.drawImage(v, 0, 0, c.width, c.height);

              try {
                const nowMs = performance.now();
                const result = landmarkerRef.current?.detectForVideo(v, nowMs);
                const landmarks: Landmark[] | undefined = result?.landmarks?.[0];
                if (landmarks && landmarks.length > 0) {
                  // Draw clean skeleton overlay
                  ctx.strokeStyle = '#14B8A6';
                  ctx.lineWidth = 3;
                  POSE_CONNECTIONS.forEach(([i, j]) => {
                    const a = landmarks[i];
                    const b = landmarks[j];
                    if (a && b && (a.visibility ?? 1) > 0.4 && (b.visibility ?? 1) > 0.4) {
                      ctx.beginPath();
                      ctx.moveTo(a.x * c.width, a.y * c.height);
                      ctx.lineTo(b.x * c.width, b.y * c.height);
                      ctx.stroke();
                    }
                  });
                  landmarks.slice(11, 29).forEach((lm) => {
                    if ((lm.visibility ?? 1) > 0.4) {
                      ctx.fillStyle = '#FFFFFF';
                      ctx.beginPath();
                      ctx.arc(lm.x * c.width, lm.y * c.height, 4.5, 0, Math.PI * 2);
                      ctx.fill();
                      ctx.strokeStyle = '#0F766E';
                      ctx.lineWidth = 2;
                      ctx.stroke();
                    }
                  });

                  evaluatePose(landmarks, nowMs);
                }
              } catch {
                // Skip transient frame errors cleanly
              }
            }
          }
          rafRef.current = requestAnimationFrame(renderLoop);
        };
        rafRef.current = requestAnimationFrame(renderLoop);
      }, 80);
    } catch (err) {
      setIsLoadingModel(false);
      stopCamera();
      setErrorMsg(
        err instanceof Error
          ? `Camera or pose model unavailable (${err.message}). Check camera permissions and internet connection.`
          : 'Could not start AI pose assistant.'
      );
    }
  };

  return (
    <div className="space-y-5">
      {/* Disclaimer */}
      <div className="rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5 flex items-start gap-2.5">
        <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
        <p className="text-xs text-amber-950 leading-relaxed">
          <strong>Training Guidance Only:</strong> This optional AI camera uses browser pose estimation to count reps, track duration, and offer general posture cues. It is not medical-grade posture analysis or injury detection.
        </p>
      </div>

      {/* Exercise Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SUPPORTED_EXERCISES.map((ex) => (
          <button
            key={ex.type}
            type="button"
            onClick={() => {
              setSelectedType(ex.type);
              resetCounters();
            }}
            className={`min-h-[42px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
              selectedType === ex.type
                ? 'bg-teal-700 text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {ex.label}
          </button>
        ))}
      </div>

      {/* Side-by-Side Camera Feed & Exercise Demonstration */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Camera Feed */}
        <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-4 sm:p-5 flex flex-col justify-between space-y-4">
          <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3] flex items-center justify-center">
            <video ref={videoRef} playsInline muted className="hidden" />
            <canvas
              ref={canvasRef}
              className={`w-full h-full object-cover ${isRunning ? 'block' : 'hidden'}`}
            />

            {!isRunning && (
              <div className="text-center p-6 text-slate-300 max-w-sm">
                <Camera className="w-10 h-10 text-teal-400 mx-auto mb-3" />
                <h3 className="font-display font-semibold text-base text-white">
                  AI Form &amp; Rep Assistant
                </h3>
                <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                  Prop your phone 1.5–2 meters away at hip height (side angle works best for squats, lunges, planks, and push-ups).
                </p>
              </div>
            )}

            {isLoadingModel && (
              <div className="absolute inset-0 bg-slate-950/75 flex flex-col items-center justify-center text-white">
                <Loader2 className="w-7 h-7 animate-spin mb-2 text-teal-400" />
                <span className="text-xs font-medium">Loading pose estimation model...</span>
              </div>
            )}
          </div>

          {/* Live Metrics Strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-center">
              <div className="text-[11px] text-slate-500">
                {selectedType === 'plank' ? 'Aligned Hold' : 'Completed Reps'}
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-teal-800 mt-0.5">
                {selectedType === 'plank' ? `${Math.round(plankAlignedSec)}s` : reps}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-center">
              <div className="text-[11px] text-slate-500">Duration</div>
              <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {Math.floor(elapsedSec / 60)}:{String(elapsedSec % 60).padStart(2, '0')}
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3 text-center">
              <div className="text-[11px] text-slate-500">
                {selectedType === 'plank' ? 'Line Angle' : 'Partial / Shallow'}
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-amber-700 mt-0.5">
                {selectedType === 'plank' ? (currentAngle ? `${currentAngle}°` : '—') : incompleteReps}
              </div>
            </div>
          </div>

          <div className="rounded-xl bg-slate-100 px-4 py-3 text-xs font-medium text-slate-800">
            Form Cue: {feedback}
          </div>

          {errorMsg && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="flex items-center gap-3">
            {!isRunning ? (
              <button
                type="button"
                disabled={isLoadingModel}
                onClick={startCamera}
                className="flex-1 min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Play className="w-4 h-4" />
                Start Form Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={stopCamera}
                className="flex-1 min-h-[48px] rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 flex items-center justify-center gap-2"
              >
                <Square className="w-4 h-4" />
                Stop Camera
              </button>
            )}
            <button
              type="button"
              onClick={resetCounters}
              className="min-h-[48px] px-4 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              <RotateCcw className="w-4 h-4" />
              Reset
            </button>
          </div>
        </div>

        {/* Side-by-Side Exercise Demonstration Card */}
        <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col justify-between space-y-4">
          {exerciseDetails ? (
            <>
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-teal-800">Target Reference</p>
                  <h3 className="font-display font-bold text-lg text-slate-900 mt-0.5">
                    {exerciseDetails.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {exerciseDetails.targetMuscles.join(' · ')}
                  </p>
                </div>

                <ExerciseIllustration illustrationKey={exerciseDetails.illustrationKey} className="h-44" />

                <div>
                  <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Posture Checklist</h4>
                  <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                    {exerciseDetails.postureCues.map((cue, idx) => (
                      <li key={idx}>{cue}</li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Step-by-Step Form</h4>
                  <ol className="space-y-1.5 text-xs text-slate-600 list-decimal pl-4">
                    {exerciseDetails.instructions.map((step, idx) => (
                      <li key={idx}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 text-xs text-slate-700">
                <strong>Beginner Alternative:</strong> {exerciseDetails.beginnerAlternative}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              <CameraOff className="w-6 h-6" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
