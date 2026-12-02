import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Camera,
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  RefreshCw,
  Search,
  Timer,
} from 'lucide-react';
import {
  COOLDOWN_ROUTINE,
  EXERCISE_LIBRARY,
  MUSCLE_CATEGORIES,
  WARMUP_ROUTINE,
} from '../data/exerciseLibrary';
import type {
  CameraExerciseType,
  Exercise,
  MuscleCategory,
  UserProfile,
  WeeklyWorkoutPlan,
} from '../types/fitness';
import { ExerciseIllustration } from './ExerciseIllustration';
import { GymCameraAssistant } from './GymCameraAssistant';

interface Props {
  profile: UserProfile;
  workoutPlan: WeeklyWorkoutPlan;
  onUpdateWorkoutPlan: (plan: WeeklyWorkoutPlan) => void;
  onSyncWorkoutCalories: (calories: number) => void;
}

const GYM_IMG = '/src/assets/images/gym_strength_equipment_1794645567181.jpg';

export const GymPlannerView: React.FC<Props> = ({
  profile,
  workoutPlan,
  onUpdateWorkoutPlan,
  onSyncWorkoutCalories,
}) => {
  const [subTab, setSubTab] = useState<'schedule' | 'library' | 'camera'>('schedule');
  const todayDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [selectedDay, setSelectedDay] = useState<string>(
    workoutPlan.days.some((d) => d.dayName === todayDayName)
      ? todayDayName
      : workoutPlan.days[0]?.dayName || 'Monday'
  );
  const [cameraExercise, setCameraExercise] = useState<CameraExerciseType>('squat');
  const [isGenerating, setIsGenerating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [moveTargetDay, setMoveTargetDay] = useState<string>('');
  const [showMovePanel, setShowMovePanel] = useState(false);
  const [recoveryWarning, setRecoveryWarning] = useState<string | null>(null);
  const [gymImgError, setGymImgError] = useState(false);

  // Rest countdown timer
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);

  // Library state
  const [selectedCategory, setSelectedCategory] = useState<'All' | MuscleCategory>('All');
  const [libraryQuery, setLibraryQuery] = useState('');
  const [activeExerciseModal, setActiveExerciseModal] = useState<Exercise | null>(null);

  useEffect(() => {
    if (restSecondsLeft <= 0) return;
    const t = setInterval(() => {
      setRestSecondsLeft((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [restSecondsLeft]);

  const activeDay = workoutPlan.days.find((d) => d.dayName === selectedDay) || workoutPlan.days[0];
  const activeDayIndex = workoutPlan.days.findIndex((d) => d.dayName === activeDay.dayName);

  const toggleExerciseComplete = (exerciseIdx: number) => {
    const updatedDays = workoutPlan.days.map((day) => {
      if (day.dayName !== activeDay.dayName) return day;
      const updatedExercises = day.exercises.map((ex, idx) =>
        idx === exerciseIdx ? { ...ex, completed: !ex.completed } : ex
      );
      return { ...day, exercises: updatedExercises };
    });

    onUpdateWorkoutPlan({ ...workoutPlan, days: updatedDays });

    const newDay = updatedDays.find((d) => d.dayName === activeDay.dayName);
    if (newDay) {
      const done = newDay.exercises.filter((e) => e.completed).length;
      const total = Math.max(1, newDay.exercises.length);
      onSyncWorkoutCalories(Math.round((done / total) * newDay.estimatedCaloriesBurned));
    }
  };

  // Check if moving activeDay's workout to targetDay puts same major muscle group on consecutive days
  const checkRecoveryConflict = (sourceIdx: number, targetIdx: number): string | null => {
    const sourceDay = workoutPlan.days[sourceIdx];
    const targetDay = workoutPlan.days[targetIdx];
    if (!sourceDay || !targetDay || sourceDay.isRestDay) return null;

    const majorGroups = ['Legs', 'Glutes', 'Back', 'Chest', 'Shoulders'];
    const sourceMuscles = sourceDay.primaryMuscles.filter((m) =>
      majorGroups.some((g) => m.toLowerCase().includes(g.toLowerCase()))
    );

    // Check neighbors of targetIdx (excluding sourceIdx if adjacent)
    const prevIdx = (targetIdx - 1 + 7) % 7;
    const nextIdx = (targetIdx + 1) % 7;
    const neighbors = [prevIdx, nextIdx].filter((idx) => idx !== sourceIdx);

    for (const nIdx of neighbors) {
      const neighbor = workoutPlan.days[nIdx];
      if (neighbor.isRestDay) continue;
      const overlap = sourceMuscles.find((sm) =>
        neighbor.primaryMuscles.some((nm) => nm.toLowerCase() === sm.toLowerCase())
      );
      if (overlap) {
        return `Heads up: Moving "${sourceDay.focus}" to ${targetDay.dayName} places ${overlap} training next to ${neighbor.dayName} (${neighbor.focus}). Consider keeping at least 48h recovery between intense sessions.`;
      }
    }
    return null;
  };

  const handleSwapDays = (force = false) => {
    if (!moveTargetDay || moveTargetDay === activeDay.dayName) return;
    const targetIdx = workoutPlan.days.findIndex((d) => d.dayName === moveTargetDay);
    if (targetIdx < 0 || activeDayIndex < 0) return;

    if (!force) {
      const conflict = checkRecoveryConflict(activeDayIndex, targetIdx);
      if (conflict) {
        setRecoveryWarning(conflict);
        return;
      }
    }

    const updated = [...workoutPlan.days];
    const sourceContent = { ...updated[activeDayIndex], dayName: updated[targetIdx].dayName };
    const targetContent = { ...updated[targetIdx], dayName: updated[activeDayIndex].dayName };
    updated[targetIdx] = sourceContent;
    updated[activeDayIndex] = targetContent;

    onUpdateWorkoutPlan({ ...workoutPlan, days: updated });
    setSelectedDay(updated[targetIdx].dayName);
    setShowMovePanel(false);
    setMoveTargetDay('');
    setRecoveryWarning(null);
  };

  const handleRegenerateAIPlan = async () => {
    setIsGenerating(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/generate-workout-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          availableExercises: EXERCISE_LIBRARY.map((e) => ({
            id: e.id,
            name: e.name,
            category: e.category,
          })),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate workout split');

      const validIds = new Set(EXERCISE_LIBRARY.map((e) => e.id));
      const normalized: WeeklyWorkoutPlan = {
        generatedAt: new Date().toISOString(),
        splitTitle: data.splitTitle || 'Personalized 7-Day Split',
        rationale: data.rationale || '',
        days: (data.days || []).map((d: WeeklyWorkoutPlan['days'][number]) => ({
          ...d,
          exercises: (d.exercises || [])
            .filter((ex) => validIds.has(ex.exerciseId))
            .map((ex) => ({ ...ex, completed: false })),
        })),
      };

      if (normalized.days.length > 0) {
        onUpdateWorkoutPlan(normalized);
        setSelectedDay(normalized.days[0].dayName);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate AI split');
    } finally {
      setIsGenerating(false);
    }
  };

  const filteredLibrary = EXERCISE_LIBRARY.filter((ex) => {
    const matchCat = selectedCategory === 'All' || ex.category === selectedCategory;
    const matchQuery =
      !libraryQuery.trim() ||
      ex.name.toLowerCase().includes(libraryQuery.toLowerCase()) ||
      ex.targetMuscles.some((m) => m.toLowerCase().includes(libraryQuery.toLowerCase()));
    return matchCat && matchQuery;
  });

  const openCameraForExercise = (type: CameraExerciseType) => {
    setCameraExercise(type);
    setSubTab('camera');
    setActiveExerciseModal(null);
  };

  return (
    <div className="space-y-6">
      {/* Header + Sub-navigation */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Gym Trainer &amp; Exercise Library</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            {workoutPlan.splitTitle}
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-slate-200/70 self-start">
          {(
            [
              ['schedule', 'Weekly Plan'],
              ['library', 'Exercise Library'],
              ['camera', 'AI Form Camera'],
            ] as const
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSubTab(id)}
              className={`min-h-[40px] px-3.5 sm:px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                subTab === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {lbl}
            </button>
          ))}
        </div>
      </div>

      {/* Rest Countdown Floating Pill if active */}
      {restSecondsLeft > 0 && (
        <div className="rounded-2xl bg-slate-900 text-white px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm">
            <Timer className="w-4 h-4 text-teal-400" />
            <span>Rest Timer</span>
            <span className="font-mono tabular-nums font-bold text-lg text-teal-300">
              {Math.floor(restSecondsLeft / 60)}:{String(restSecondsLeft % 60).padStart(2, '0')}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setRestSecondsLeft(0)}
            className="min-h-[36px] px-3 rounded-lg bg-slate-800 text-xs font-semibold hover:bg-slate-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* SUB-TAB 1: WEEKLY GYM PLANNER */}
      {subTab === 'schedule' && (
        <div className="space-y-5">
          {/* Split Banner & AI Regenerate */}
          <div className="rounded-3xl border border-slate-200 bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-4 h-40 lg:h-auto bg-slate-100">
              {!gymImgError ? (
                <img
                  src={GYM_IMG}
                  alt="Strength training dumbbells and glute fabric band"
                  referrerPolicy="no-referrer"
                  onError={() => setGymImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-slate-200" />
              )}
            </div>
            <div className="lg:col-span-8 p-5 sm:p-6 flex flex-col justify-between gap-4">
              <div>
                <h2 className="font-display font-bold text-lg text-slate-900">{workoutPlan.splitTitle}</h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                  {workoutPlan.rationale}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={handleRegenerateAIPlan}
                  disabled={isGenerating}
                  className="min-h-[44px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 disabled:opacity-50 flex items-center gap-2"
                >
                  {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  {isGenerating ? 'Building AI Split...' : 'Adapt Split with AI'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowMovePanel((v) => !v);
                    setRecoveryWarning(null);
                  }}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Move Workout Day
                </button>
              </div>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {/* Day Selector */}
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {workoutPlan.days.map((day) => {
              const active = day.dayName === activeDay.dayName;
              const done = day.exercises.filter((e) => e.completed).length;
              return (
                <button
                  key={day.dayName}
                  type="button"
                  onClick={() => {
                    setSelectedDay(day.dayName);
                    setRecoveryWarning(null);
                  }}
                  className={`min-h-[52px] px-4 py-2 rounded-2xl text-left border transition-colors shrink-0 ${
                    active
                      ? 'bg-slate-900 border-slate-900 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs font-semibold">{day.dayName}</div>
                  <div className={`text-[11px] mt-0.5 ${active ? 'text-slate-300' : 'text-slate-500'}`}>
                    {day.isRestDay ? 'Recovery' : `${done}/${day.exercises.length} done`}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Move Workout Panel */}
          {showMovePanel && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                <span className="text-xs font-semibold text-slate-800">
                  Swap <strong>{activeDay.dayName} ({activeDay.focus})</strong> with:
                </span>
                <select
                  value={moveTargetDay}
                  onChange={(e) => {
                    setMoveTargetDay(e.target.value);
                    setRecoveryWarning(null);
                  }}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs bg-white"
                >
                  <option value="">Select day...</option>
                  {workoutPlan.days
                    .filter((d) => d.dayName !== activeDay.dayName)
                    .map((d) => (
                      <option key={d.dayName} value={d.dayName}>
                        {d.dayName} — {d.focus}
                      </option>
                    ))}
                </select>
                <button
                  type="button"
                  disabled={!moveTargetDay}
                  onClick={() => handleSwapDays(false)}
                  className="min-h-[42px] px-4 rounded-xl bg-teal-700 text-white text-xs font-semibold disabled:opacity-50"
                >
                  Confirm Swap
                </button>
              </div>
              {recoveryWarning && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2 text-xs text-amber-950">
                    <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <span>{recoveryWarning}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSwapDays(true)}
                    className="min-h-[38px] px-3 rounded-lg bg-amber-700 text-white text-xs font-semibold whitespace-nowrap shrink-0"
                  >
                    Move Anyway
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Active Day Workout Summary + Warmup/Cooldown */}
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <div className="text-xs text-slate-500">
                  {activeDay.dayName} · Target: {activeDay.primaryMuscles.join(', ')}
                </div>
                <h3 className="font-display font-bold text-xl text-slate-900 mt-0.5">
                  {activeDay.focus}
                </h3>
              </div>
              <div className="flex items-center gap-4 text-xs font-mono tabular-nums text-slate-700">
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-teal-700" />
                  {activeDay.estimatedDurationMin} min
                </span>
                <span>~{activeDay.estimatedCaloriesBurned} kcal</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <span className="font-semibold text-teal-800 block mb-1">Warm-Up Routine</span>
                <span className="text-slate-600 leading-relaxed">{activeDay.warmUpNote}</span>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <span className="font-semibold text-slate-800 block mb-1">Cool-Down Routine</span>
                <span className="text-slate-600 leading-relaxed">{activeDay.coolDownNote}</span>
              </div>
            </div>

            {/* Exercise Checklist */}
            <div className="space-y-3 pt-2">
              {activeDay.exercises.map((item, idx) => {
                const ex = EXERCISE_LIBRARY.find((e) => e.id === item.exerciseId);
                if (!ex) return null;

                return (
                  <div
                    key={`${item.exerciseId}-${idx}`}
                    className={`rounded-2xl border p-4 transition-colors ${
                      item.completed
                        ? 'border-teal-200 bg-teal-50/40'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                      {/* Completion Checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleExerciseComplete(idx)}
                        aria-label={`Mark ${ex.name} ${item.completed ? 'incomplete' : 'complete'}`}
                        className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-teal-700 hover:bg-teal-50 self-start sm:self-center shrink-0"
                      >
                        {item.completed ? (
                          <CheckCircle2 className="w-6 h-6 text-teal-700" />
                        ) : (
                          <Circle className="w-6 h-6 text-slate-300" />
                        )}
                      </button>

                      {/* Illustration Thumbnail */}
                      <div className="w-28 shrink-0">
                        <ExerciseIllustration illustrationKey={ex.illustrationKey} className="h-20" />
                      </div>

                      {/* Details */}
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span>{ex.category}</span>
                          <span aria-hidden="true">·</span>
                          <span>{ex.targetMuscles.join(', ')}</span>
                        </div>
                        <h4
                          className={`font-display font-bold text-base mt-0.5 ${
                            item.completed ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {ex.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-xs font-mono tabular-nums text-slate-700">
                          <span>
                            <strong>{item.sets}</strong> sets × <strong>{item.reps}</strong>
                          </span>
                          <span>Rest {item.restSec}s</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          Beginner swap: {ex.beginnerAlternative}
                        </p>
                      </div>

                      {/* Actions */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {item.restSec > 0 && (
                          <button
                            type="button"
                            onClick={() => setRestSecondsLeft(item.restSec)}
                            className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Rest {item.restSec}s
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setActiveExerciseModal(ex)}
                          className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Form Guide
                        </button>
                        {ex.cameraSupported && (
                          <button
                            type="button"
                            onClick={() => openCameraForExercise(ex.cameraSupported!)}
                            className="min-h-[40px] px-3 rounded-xl bg-teal-50 text-teal-800 text-xs font-semibold hover:bg-teal-100 flex items-center gap-1"
                          >
                            <Camera className="w-3.5 h-3.5" />
                            AI Camera
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: COMPLETE EXERCISE LIBRARY */}
      {subTab === 'library' && (
        <div className="space-y-5">
          {/* Warmup & Cooldown Reference */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display font-bold text-sm text-teal-800 mb-2">Standard 6-Min Warm-Up</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                {WARMUP_ROUTINE.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h3 className="font-display font-bold text-sm text-slate-900 mb-2">Standard 5-Min Cool-Down</h3>
              <ul className="space-y-1.5 text-xs text-slate-600 list-disc pl-4">
                {COOLDOWN_ROUTINE.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Search & Category Filter */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={libraryQuery}
                onChange={(e) => setLibraryQuery(e.target.value)}
                placeholder="Search squats, hip thrusts, lat pulldowns, planks, treadmill..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {(['All', ...MUSCLE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[40px] px-3.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Exercise Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLibrary.map((ex) => (
              <div
                key={ex.id}
                className="rounded-3xl border border-slate-200 bg-white p-5 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span className="font-semibold text-teal-800">{ex.category}</span>
                    <span className="font-mono tabular-nums">
                      {ex.defaultSets}× {ex.defaultReps}
                    </span>
                  </div>
                  <ExerciseIllustration illustrationKey={ex.illustrationKey} className="h-32" />
                  <div>
                    <h3 className="font-display font-bold text-base text-slate-900">{ex.name}</h3>
                    <p className="text-xs text-slate-500 mt-0.5">{ex.targetMuscles.join(' · ')}</p>
                    <p className="text-xs text-slate-600 mt-2 line-clamp-2">{ex.postureCues[0]}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setActiveExerciseModal(ex)}
                    className="flex-1 min-h-[42px] rounded-xl border border-slate-200 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                  >
                    Posture &amp; Steps
                  </button>
                  {ex.cameraSupported && (
                    <button
                      type="button"
                      onClick={() => openCameraForExercise(ex.cameraSupported!)}
                      className="min-h-[42px] px-3 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 flex items-center gap-1"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Form
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB-TAB 3: AI GYM CAMERA ASSISTANT */}
      {subTab === 'camera' && <GymCameraAssistant initialExercise={cameraExercise} />}

      {/* Exercise Detail Modal */}
      {activeExerciseModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-sm p-0 sm:p-4">
          <div className="w-full max-w-lg rounded-t-3xl sm:rounded-3xl bg-white p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-teal-800">{activeExerciseModal.category}</p>
                <h3 className="font-display font-bold text-xl text-slate-900 mt-0.5">
                  {activeExerciseModal.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeExerciseModal.targetMuscles.join(' · ')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveExerciseModal(null)}
                className="min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700"
              >
                Close
              </button>
            </div>

            <ExerciseIllustration illustrationKey={activeExerciseModal.illustrationKey} className="h-44" />

            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500">Sets</div>
                <div className="font-mono font-bold text-sm text-slate-900">{activeExerciseModal.defaultSets}</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500">Reps / Time</div>
                <div className="font-mono font-bold text-sm text-slate-900">{activeExerciseModal.defaultReps}</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5">
                <div className="text-[11px] text-slate-500">Rest</div>
                <div className="font-mono font-bold text-sm text-slate-900">{activeExerciseModal.defaultRestSec}s</div>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Correct Posture Cues</h4>
              <ul className="space-y-1 text-xs text-slate-600 list-disc pl-4">
                {activeExerciseModal.postureCues.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-900 mb-1.5">Instructions</h4>
              <ol className="space-y-1 text-xs text-slate-600 list-decimal pl-4">
                {activeExerciseModal.instructions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ol>
            </div>

            <div className="rounded-xl bg-teal-50/70 border border-teal-200 p-3 text-xs text-teal-950">
              <strong>Beginner Alternative:</strong> {activeExerciseModal.beginnerAlternative}
            </div>

            {activeExerciseModal.cameraSupported && (
              <button
                type="button"
                onClick={() => openCameraForExercise(activeExerciseModal.cameraSupported!)}
                className="w-full min-h-[46px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-2"
              >
                <Camera className="w-4 h-4" />
                Practice with AI Form Camera
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
