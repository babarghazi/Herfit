import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Eye,
  EyeOff,
  FileBarChart2,
  Loader2,
  Lock,
  Plus,
  Ruler,
  Settings,
  Trash2,
} from 'lucide-react';
import type {
  CalculatedTargets,
  DailyLog,
  MeasurementEntry,
  ProgressPhoto,
  UserProfile,
  WeeklyAIReport,
  WeeklyWorkoutPlan,
  WeightEntry,
} from '../types/fitness';
import { getTodayISO } from '../utils/calculations';
import {
  deletePrivateProgressPhoto,
  getPrivateProgressPhotos,
  savePrivateProgressPhoto,
} from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface Props {
  profile: UserProfile;
  targets: CalculatedTargets;
  weightHistory: WeightEntry[];
  measurements: MeasurementEntry[];
  dailyLogs: Record<string, DailyLog>;
  workoutPlan: WeeklyWorkoutPlan;
  weeklyReport: WeeklyAIReport | null;
  onAddWeight: (weightKg: number) => void;
  onAddMeasurement: (entry: Omit<MeasurementEntry, 'id'>) => void;
  onSaveWeeklyReport: (report: WeeklyAIReport) => void;
  onEditProfile: () => void;
}

export const ProgressView: React.FC<Props> = ({
  profile,
  targets,
  weightHistory,
  measurements,
  dailyLogs,
  workoutPlan,
  weeklyReport,
  onAddWeight,
  onAddMeasurement,
  onSaveWeeklyReport,
  onEditProfile,
}) => {
  const [newWeight, setNewWeight] = useState(String(profile.currentWeightKg));
  const [waistCm, setWaistCm] = useState('');
  const [hipCm, setHipCm] = useState('');
  const [armCm, setArmCm] = useState('');
  const [thighCm, setThighCm] = useState('');

  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [photosRevealed, setPhotosRevealed] = useState(false);
  const [photoLabel, setPhotoLabel] = useState('Week Check-In');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  useEffect(() => {
    getPrivateProgressPhotos().then(setPhotos);
  }, []);

  const latestWeight =
    weightHistory.length > 0
      ? weightHistory[weightHistory.length - 1].weightKg
      : profile.currentWeightKg;

  const firstWeight =
    weightHistory.length > 0 ? weightHistory[0].weightKg : profile.currentWeightKg;
  const weightDelta = Number((latestWeight - firstWeight).toFixed(1));

  const latestMeasurement = measurements.length > 0 ? measurements[measurements.length - 1] : null;

  // Weekly nutrition & workout averages
  const logEntries = Object.values(dailyLogs).filter((l) => l.meals.length > 0).slice(-7);
  const avgCalories =
    logEntries.length > 0
      ? Math.round(
          logEntries.reduce(
            (sum, d) => sum + d.meals.reduce((mSum, m) => mSum + m.totalCalories, 0),
            0
          ) / logEntries.length
        )
      : 0;
  const avgProtein =
    logEntries.length > 0
      ? Math.round(
          logEntries.reduce(
            (sum, d) => sum + d.meals.reduce((mSum, m) => mSum + m.totalProtein, 0),
            0
          ) / logEntries.length
        )
      : 0;

  const totalScheduledExercises = workoutPlan.days
    .filter((d) => !d.isRestDay)
    .reduce((sum, d) => sum + d.exercises.length, 0);
  const completedScheduledExercises = workoutPlan.days
    .filter((d) => !d.isRestDay)
    .reduce((sum, d) => sum + d.exercises.filter((e) => e.completed).length, 0);
  const workoutCompletionPct =
    totalScheduledExercises > 0
      ? Math.round((completedScheduledExercises / totalScheduledExercises) * 100)
      : 0;

  const handleWeightSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = Number(newWeight);
    if (!val || val < 30 || val > 220) return;
    onAddWeight(Number(val.toFixed(1)));
  };

  const handleMeasurementSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!waistCm && !hipCm && !armCm && !thighCm) return;
    onAddMeasurement({
      date: getTodayISO(),
      waistCm: waistCm ? Number(waistCm) : undefined,
      hipCm: hipCm ? Number(hipCm) : undefined,
      armCm: armCm ? Number(armCm) : undefined,
      thighCm: thighCm ? Number(thighCm) : undefined,
    });
    setWaistCm('');
    setHipCm('');
    setArmCm('');
    setThighCm('');
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = async () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.78);
        const photo: ProgressPhoto = {
          id: `photo-${Date.now()}`,
          date: getTodayISO(),
          label: photoLabel || 'Progress Check-In',
          dataUrl,
        };
        await savePrivateProgressPhoto(photo);
        setPhotos((prev) => [photo, ...prev]);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDeletePhoto = async (id: string) => {
    await deletePrivateProgressPhoto(id);
    setPhotos((prev) => prev.filter((p) => p.id !== id));
  };

  const handleGenerateReport = async () => {
    setIsGeneratingReport(true);
    setReportError(null);
    try {
      const resp = await fetch('/api/ai/weekly-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          targets,
          weeklyStats: {
            latestWeightKg: latestWeight,
            weightDeltaKg: weightDelta,
            avgCalories: avgCalories || targets.calorieTarget,
            avgProtein: avgProtein || targets.proteinG,
            workoutCompletionPct,
            waistCm: latestMeasurement?.waistCm,
            hipCm: latestMeasurement?.hipCm,
          },
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate weekly report');
      onSaveWeeklyReport({
        generatedAt: new Date().toISOString(),
        headline: data.headline,
        summary: data.summary,
        highlights: data.highlights || [],
        adjustments: data.adjustments || [],
      });
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Report generation failed');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  // Build SVG Weight Chart coordinates
  const chartPoints = weightHistory.slice(-10);
  const renderWeightChart = () => {
    if (chartPoints.length < 2) {
      return (
        <div className="h-36 rounded-2xl bg-slate-50 border border-slate-200/80 flex items-center justify-center text-xs text-slate-500 px-4 text-center">
          Log at least 2 weight check-ins to visualize your weight trend line.
        </div>
      );
    }
    const minW = Math.min(...chartPoints.map((p) => p.weightKg), profile.targetWeightKg) - 1;
    const maxW = Math.max(...chartPoints.map((p) => p.weightKg), profile.targetWeightKg) + 1;
    const span = Math.max(1, maxW - minW);
    const width = 400;
    const height = 130;
    const padX = 24;
    const padY = 18;

    const coords = chartPoints.map((pt, i) => {
      const x = padX + (i / (chartPoints.length - 1)) * (width - padX * 2);
      const y = height - padY - ((pt.weightKg - minW) / span) * (height - padY * 2);
      return { x, y, pt };
    });

    const targetY =
      height - padY - ((profile.targetWeightKg - minW) / span) * (height - padY * 2);

    const pathD = coords.map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x} ${c.y}`).join(' ');

    return (
      <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3">
        <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-36">
          {/* Target line */}
          <line
            x1={padX}
            y1={targetY}
            x2={width - padX}
            y2={targetY}
            stroke="#0F766E"
            strokeWidth="1.5"
            strokeDasharray="4 4"
            opacity="0.55"
          />
          <text x={width - padX} y={Math.max(12, targetY - 4)} textAnchor="end" fontSize="9" fill="#0F766E">
            Goal {profile.targetWeightKg}kg
          </text>
          {/* Weight trend path */}
          <path d={pathD} fill="none" stroke="#0F766E" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          {coords.map(({ x, y, pt }) => (
            <g key={pt.id}>
              <circle cx={x} cy={y} r="4.5" fill="#FFFFFF" stroke="#0F766E" strokeWidth="2.5" />
              <text x={x} y={y - 8} textAnchor="middle" fontSize="9" fill="#0F172A" fontWeight="600">
                {pt.weightKg}
              </text>
            </g>
          ))}
        </svg>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Progress &amp; Weekly Check-In</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Track weight trends, body measurements, weekly adherence, and private progress photos.
          </p>
        </div>
        <button
          type="button"
          onClick={onEditProfile}
          className="min-h-[44px] px-4 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 flex items-center gap-2 self-start"
        >
          <Settings className="w-4 h-4" />
          Edit Profile &amp; Goals
        </button>
      </div>

      {/* PWA Install Card for Android/iOS APK-like Experience */}
      <PWAInstallButton variant="card" />

      {/* 4-Column Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Current / Target Weight</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {latestWeight} <span className="text-sm font-normal text-slate-400">/ {profile.targetWeightKg} kg</span>
          </div>
          <div className="text-xs text-teal-800 mt-0.5">
            {weightDelta === 0 ? 'Baseline logged' : `${weightDelta > 0 ? '+' : ''}${weightDelta} kg change`}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Workout Completion</div>
          <div className="text-xl font-bold font-mono tabular-nums text-teal-800 mt-1">
            {workoutCompletionPct}%
          </div>
          <div className="text-xs text-slate-500 mt-0.5">
            {completedScheduledExercises} / {totalScheduledExercises} exercises
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Avg Daily Calories</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {avgCalories > 0 ? `${avgCalories}` : '—'} <span className="text-xs font-normal text-slate-400">kcal</span>
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Target {targets.calorieTarget} kcal</div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="text-xs text-slate-500">Avg Daily Protein</div>
          <div className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
            {avgProtein > 0 ? `${avgProtein}g` : '—'}
          </div>
          <div className="text-xs text-slate-500 mt-0.5">Target {targets.proteinG}g / day</div>
        </div>
      </div>

      {/* Weight History + Body Measurements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <h2 className="font-display font-bold text-lg text-slate-900">Weight History</h2>
          {renderWeightChart()}

          <form onSubmit={handleWeightSubmit} className="flex items-center gap-2.5">
            <input
              type="number"
              step="0.1"
              min={30}
              max={220}
              value={newWeight}
              onChange={(e) => setNewWeight(e.target.value)}
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm font-mono tabular-nums"
              placeholder="Weight in kg"
            />
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 whitespace-nowrap"
            >
              Log Weight
            </button>
          </form>

          {weightHistory.length > 0 && (
            <div className="divide-y divide-slate-100 max-h-40 overflow-y-auto">
              {[...weightHistory].reverse().map((w) => (
                <div key={w.id} className="py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-500">{w.date}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900">{w.weightKg} kg</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Body Measurements */}
        <div className="lg:col-span-6 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Ruler className="w-4 h-4 text-teal-700" />
              Body Measurements (cm)
            </h2>
            {latestMeasurement && (
              <span className="text-xs text-slate-500">Latest: {latestMeasurement.date}</span>
            )}
          </div>

          {latestMeasurement && (
            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="text-[11px] text-slate-500">Waist</div>
                <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                  {latestMeasurement.waistCm ?? '—'} cm
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="text-[11px] text-slate-500">Hip</div>
                <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                  {latestMeasurement.hipCm ?? '—'} cm
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="text-[11px] text-slate-500">Arm</div>
                <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                  {latestMeasurement.armCm ?? '—'} cm
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-3">
                <div className="text-[11px] text-slate-500">Thigh</div>
                <div className="font-mono font-bold text-sm text-slate-900 mt-0.5">
                  {latestMeasurement.thighCm ?? '—'} cm
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleMeasurementSubmit} className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <input
                type="number"
                step="0.5"
                placeholder="Waist (cm)"
                value={waistCm}
                onChange={(e) => setWaistCm(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-mono tabular-nums"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Hip (cm)"
                value={hipCm}
                onChange={(e) => setHipCm(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-mono tabular-nums"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Arm (cm)"
                value={armCm}
                onChange={(e) => setArmCm(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-mono tabular-nums"
              />
              <input
                type="number"
                step="0.5"
                placeholder="Thigh (cm)"
                value={thighCm}
                onChange={(e) => setThighCm(e.target.value)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs font-mono tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 hover:bg-slate-100 flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Save Measurements
            </button>
          </form>
        </div>
      </div>

      {/* Weekly AI Report */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <FileBarChart2 className="w-4 h-4 text-teal-700" />
              Weekly AI Progress Report
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Analyzes your calorie averages, protein consistency, workouts, and measurements.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGenerateReport}
            disabled={isGeneratingReport}
            className="min-h-[44px] px-5 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 disabled:opacity-50 flex items-center gap-2 self-start"
          >
            {isGeneratingReport && <Loader2 className="w-4 h-4 animate-spin" />}
            {isGeneratingReport ? 'Preparing Report...' : 'Generate Weekly Report'}
          </button>
        </div>

        {reportError && (
          <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
            {reportError}
          </p>
        )}

        {weeklyReport ? (
          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-5 space-y-4">
            <div>
              <h3 className="font-display font-bold text-base text-slate-900">{weeklyReport.headline}</h3>
              <p className="text-sm text-slate-700 mt-1 leading-relaxed">{weeklyReport.summary}</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <h4 className="font-semibold text-teal-800 mb-1.5">This Week’s Highlights</h4>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {weeklyReport.highlights.map((h, i) => (
                    <li key={i}>{h}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold text-slate-900 mb-1.5">Recommendations for Next Week</h4>
                <ul className="space-y-1.5 text-slate-700 list-disc pl-4">
                  {weeklyReport.adjustments.map((a, i) => (
                    <li key={i}>{a}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500 py-3">
            Tap “Generate Weekly Report” whenever you want personalized feedback based on your logged week.
          </p>
        )}
      </section>

      {/* Private Progress Photos (Stored Locally on Device) */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900 flex items-center gap-2">
              <Lock className="w-4 h-4 text-teal-700" />
              Private Progress Photos
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Stored strictly on this device in private browser storage — never uploaded to any server.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setPhotosRevealed((v) => !v)}
              className="min-h-[42px] px-3.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
            >
              {photosRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {photosRevealed ? 'Hide / Blur' : 'Reveal Photos'}
            </button>
            <button
              type="button"
              onClick={() => photoInputRef.current?.click()}
              className="min-h-[42px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Camera className="w-3.5 h-3.5" />
              Add Photo
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>
        </div>

        <div className="max-w-xs">
          <input
            type="text"
            value={photoLabel}
            onChange={(e) => setPhotoLabel(e.target.value)}
            placeholder="Label (e.g. Week 4 Front)"
            className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-xs"
          />
        </div>

        {photos.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 py-8 text-center text-xs text-slate-500">
            No private check-in photos saved yet.
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {photos.map((photo) => (
              <div key={photo.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-slate-50">
                <div className="relative aspect-[3/4] overflow-hidden bg-slate-200">
                  <img
                    src={photo.dataUrl}
                    alt={photo.label}
                    className={`w-full h-full object-cover transition-all duration-200 ${
                      photosRevealed ? 'blur-0' : 'blur-xl scale-105'
                    }`}
                  />
                  {!photosRevealed && (
                    <div className="absolute inset-0 flex items-center justify-center bg-slate-900/20 text-white text-xs font-semibold">
                      Private (Hidden)
                    </div>
                  )}
                </div>
                <div className="p-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-slate-900 truncate">{photo.label}</div>
                    <div className="text-[11px] text-slate-500">{photo.date}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(photo.id)}
                    aria-label="Delete private photo"
                    className="min-h-[36px] min-w-[36px] rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
