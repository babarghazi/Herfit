import React, { useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import type {
  CalculatedTargets,
  DailyLog,
  UserProfile,
  WeeklyWorkoutPlan,
} from '../types/fitness';
import { getWeekDates } from '../utils/calculations';

interface Props {
  profile: UserProfile;
  targets: CalculatedTargets;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  dailyLog: DailyLog;
  workoutPlan: WeeklyWorkoutPlan | null;
  onAddWater: (deltaMl: number) => void;
  onUpdateSteps: (steps: number) => void;
  onUpdateExerciseCalories: (kcal: number) => void;
  onDeleteMeal: (mealId: string) => void;
  onOpenScanner: (mode?: 'camera' | 'manual') => void;
  onOpenGym: () => void;
  onOpenCoach: () => void;
}

const PLATE_IMG = '/src/assets/images/pakistani_balanced_plate_1794645566313.jpg';

export const DailyDashboard: React.FC<Props> = ({
  profile,
  targets,
  selectedDate,
  onSelectDate,
  dailyLog,
  workoutPlan,
  onAddWater,
  onUpdateSteps,
  onUpdateExerciseCalories,
  onDeleteMeal,
  onOpenScanner,
  onOpenGym,
  onOpenCoach,
}) => {
  const [plateError, setPlateError] = useState(false);
  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsDraft, setStepsDraft] = useState(String(dailyLog.steps));

  const weekDates = getWeekDates();
  const activeDayObj = weekDates.find((d) => d.date === selectedDate);
  const todayWorkout = workoutPlan?.days.find((d) => d.dayName === activeDayObj?.dayName);

  const consumedCalories = dailyLog.meals.reduce((sum, m) => sum + m.totalCalories, 0);
  const consumedProtein = dailyLog.meals.reduce((sum, m) => sum + m.totalProtein, 0);
  const consumedCarbs = dailyLog.meals.reduce((sum, m) => sum + m.totalCarbs, 0);
  const consumedFat = dailyLog.meals.reduce((sum, m) => sum + m.totalFat, 0);
  const consumedFiber = dailyLog.meals.reduce((sum, m) => sum + m.totalFiber, 0);

  const remainingCalories = Math.max(0, targets.calorieTarget - consumedCalories);
  const overCalories = Math.max(0, consumedCalories - targets.calorieTarget);
  const caloriePct = Math.min(100, Math.round((consumedCalories / Math.max(targets.calorieTarget, 1)) * 100));

  const ringRadius = 56;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const strokeOffset = ringCircumference - (caloriePct / 100) * ringCircumference;

  const waterPct = Math.min(100, Math.round((dailyLog.waterMl / Math.max(targets.waterTargetMl, 1)) * 100));
  const stepsPct = Math.min(100, Math.round((dailyLog.steps / Math.max(targets.stepsTarget, 1)) * 100));

  const completedExercisesCount = todayWorkout?.exercises.filter((e) => e.completed).length || 0;
  const totalExercisesCount = todayWorkout?.exercises.length || 0;

  return (
    <div className="space-y-6">
      {/* Greeting + Horizontal Date Selector */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            {activeDayObj?.dayName || 'Today'} · Goal: {profile.mainGoal.replace('_', ' ')}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-0.5 text-balance">
            {profile.name ? `Salam, ${profile.name}` : 'Your Daily Summary'}
          </h1>
        </div>

        {/* Horizontal 7-Day Date Scroller */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {weekDates.map((d) => {
            const active = d.date === selectedDate;
            return (
              <button
                key={d.date}
                type="button"
                onClick={() => onSelectDate(d.date)}
                className={`min-h-[48px] min-w-[46px] flex flex-col items-center justify-center rounded-2xl px-2.5 py-1.5 text-xs transition-colors shrink-0 ${
                  active
                    ? 'bg-teal-700 text-white font-semibold'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span className={active ? 'text-teal-100 text-[10px]' : 'text-slate-400 text-[10px]'}>
                  {d.dayShort}
                </span>
                <span className="font-mono tabular-nums text-sm mt-0.5">{d.dayNum}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Dashboard Split: Calorie Ring & Macros + Quick Camera Food Scan */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Calorie & Macro Card */}
        <section className="lg:col-span-8 rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* SVG Calorie Progress Ring */}
            <div className="flex items-center gap-6">
              <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
                <svg className="w-36 h-36 -rotate-90" viewBox="0 0 140 140" aria-label="Daily calorie ring">
                  <circle
                    cx="70"
                    cy="70"
                    r={ringRadius}
                    fill="none"
                    stroke="#E2E8F0"
                    strokeWidth="12"
                  />
                  <circle
                    cx="70"
                    cy="70"
                    r={ringRadius}
                    fill="none"
                    stroke={overCalories > 0 ? '#D97706' : '#0F766E'}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={strokeOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                    {overCalories > 0 ? `+${overCalories}` : remainingCalories}
                  </span>
                  <span className="text-[11px] font-medium text-slate-500">
                    {overCalories > 0 ? 'kcal over' : 'kcal left'}
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <div>
                  <div className="text-xs text-slate-500">Daily Target</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                    {targets.calorieTarget.toLocaleString()} kcal
                  </div>
                </div>
                <div className="flex items-center gap-5 pt-1">
                  <div>
                    <div className="text-xs text-slate-500">Consumed</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-teal-800">
                      {Math.round(consumedCalories)} kcal
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-500">Exercise Burn</div>
                    <div className="text-base font-semibold font-mono tabular-nums text-amber-700">
                      {dailyLog.exerciseCalories} kcal
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Macro Bars */}
            <div className="flex-1 grid grid-cols-1 gap-3.5 sm:border-l sm:border-slate-100 sm:pl-6">
              <MacroProgressRow
                label="Protein"
                current={Math.round(consumedProtein)}
                target={targets.proteinG}
                colorClass="bg-teal-700"
              />
              <MacroProgressRow
                label="Carbohydrates"
                current={Math.round(consumedCarbs)}
                target={targets.carbsG}
                colorClass="bg-amber-600"
              />
              <MacroProgressRow
                label="Healthy Fats"
                current={Math.round(consumedFat)}
                target={targets.fatG}
                colorClass="bg-rose-600"
              />
              <MacroProgressRow
                label="Dietary Fiber"
                current={Math.round(consumedFiber)}
                target={targets.fiberG}
                colorClass="bg-slate-700"
              />
            </div>
          </div>

          {/* Primary Food Logging Actions */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-6 pt-5 border-t border-slate-100">
            <button
              type="button"
              onClick={() => onOpenScanner('camera')}
              className="min-h-[48px] rounded-2xl bg-teal-700 text-white px-4 py-3 text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center justify-center gap-2"
            >
              <Camera className="w-4 h-4" />
              Scan Meal with AI Camera
            </button>
            <button
              type="button"
              onClick={() => onOpenScanner('manual')}
              className="min-h-[48px] rounded-2xl border border-slate-200 bg-slate-50 text-slate-800 px-4 py-3 text-sm font-semibold hover:bg-slate-100 transition-colors flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" />
              Add Pakistani / Everyday Food
            </button>
          </div>
        </section>

        {/* Right Showcase Card: Plate Recognition Inspiration + Coach Trigger */}
        <aside className="lg:col-span-4 rounded-3xl border border-slate-200 bg-white overflow-hidden flex flex-col justify-between">
          <div className="relative h-44 bg-slate-100">
            {!plateError ? (
              <img
                src={PLATE_IMG}
                alt="Balanced Pakistani meal with whole wheat chapati, grilled chicken tikka, salad, and yogurt raita"
                referrerPolicy="no-referrer"
                onError={() => setPlateError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-slate-400">
                <Utensils className="w-8 h-8" />
              </div>
            )}
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-display font-semibold text-base text-slate-900">
                Smart Plate Recognition
              </h3>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                Snap chapati, chicken karahi, daal, biryani, or snacks — edit portions anytime before saving.
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenCoach}
              className="mt-4 w-full min-h-[44px] rounded-xl border border-teal-700/25 bg-teal-50/70 text-teal-900 text-xs font-semibold hover:bg-teal-100/80 transition-colors"
            >
              Ask AI Coach: What should I eat next?
            </button>
          </div>
        </aside>
      </div>

      {/* Hydration, Steps & Today's Workout Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Water Intake */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Droplets className="w-4 h-4 text-teal-700" />
              <span className="text-xs font-semibold">Water Intake</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              {waterPct}% of {(targets.waterTargetMl / 1000).toFixed(1)}L
            </span>
          </div>
          <div className="mt-2 flex items-baseline gap-1.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
              {dailyLog.waterMl}
            </span>
            <span className="text-xs text-slate-500">ml</span>
          </div>
          <div className="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-teal-600 transition-all"
              style={{ width: `${waterPct}%` }}
            />
          </div>
          <div className="flex items-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => onAddWater(250)}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors"
            >
              +250 ml Glass
            </button>
            <button
              type="button"
              onClick={() => onAddWater(500)}
              className="flex-1 min-h-[44px] rounded-xl bg-teal-50 hover:bg-teal-100 text-xs font-semibold text-teal-900 transition-colors"
            >
              +500 ml Bottle
            </button>
          </div>
        </div>

        {/* Daily Steps */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-slate-700">
              <Footprints className="w-4 h-4 text-amber-600" />
              <span className="text-xs font-semibold">Daily Steps</span>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-500">
              Target {targets.stepsTarget.toLocaleString()}
            </span>
          </div>
          <div className="mt-2 flex items-baseline justify-between">
            {editingSteps ? (
              <div className="flex items-center gap-2 w-full">
                <input
                  type="number"
                  value={stepsDraft}
                  onChange={(e) => setStepsDraft(e.target.value)}
                  className="w-28 min-h-[40px] rounded-lg border border-slate-300 px-2.5 text-sm font-mono tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    onUpdateSteps(Math.max(0, Number(stepsDraft) || 0));
                    setEditingSteps(false);
                  }}
                  className="min-h-[40px] px-3 rounded-lg bg-teal-700 text-white text-xs font-semibold"
                >
                  Save
                </button>
              </div>
            ) : (
              <>
                <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                  {dailyLog.steps.toLocaleString()}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setStepsDraft(String(dailyLog.steps));
                    setEditingSteps(true);
                  }}
                  className="text-xs font-medium text-teal-700 hover:underline min-h-[36px] px-2"
                >
                  Edit
                </button>
              </>
            )}
          </div>
          <div className="h-2 rounded-full bg-slate-100 mt-3 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-600 transition-all"
              style={{ width: `${stepsPct}%` }}
            />
          </div>
          <div className="flex items-center gap-2 mt-4">
            <button
              type="button"
              onClick={() => onUpdateSteps(dailyLog.steps + 1000)}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors"
            >
              +1,000 steps
            </button>
            <button
              type="button"
              onClick={() => onUpdateSteps(dailyLog.steps + 2500)}
              className="flex-1 min-h-[44px] rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors"
            >
              +2,500 steps
            </button>
          </div>
        </div>

        {/* Today's Workout Card */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-slate-700">
                <Dumbbell className="w-4 h-4 text-teal-700" />
                <span className="text-xs font-semibold">Scheduled Workout</span>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {todayWorkout?.estimatedDurationMin || 20} min
              </span>
            </div>
            <h3 className="font-display font-bold text-base text-slate-900 mt-2">
              {todayWorkout?.focus || 'Recovery & Mobility'}
            </h3>
            <p className="text-xs text-slate-600 mt-1">
              {completedExercisesCount} / {totalExercisesCount} exercises completed
            </p>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <button
              type="button"
              onClick={onOpenGym}
              className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold transition-colors"
            >
              Open Workout
            </button>
            <button
              type="button"
              onClick={() => onUpdateExerciseCalories(dailyLog.exerciseCalories + 100)}
              className="min-h-[44px] px-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
              title="Log extra 100 kcal activity burn"
            >
              <Flame className="w-3.5 h-3.5 text-amber-600" />
              +100 kcal
            </button>
          </div>
        </div>
      </div>

      {/* Today's Food Diary */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h2 className="font-display font-bold text-lg text-slate-900">Food Diary</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {dailyLog.meals.length} {dailyLog.meals.length === 1 ? 'meal' : 'meals'} logged for{' '}
              {activeDayObj?.dayName || selectedDate}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenScanner('camera')}
            className="min-h-[44px] px-4 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            Log Food
          </button>
        </div>

        {dailyLog.meals.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-slate-700">No meals logged for this day yet.</p>
            <p className="text-xs text-slate-500 mt-1">
              Use the AI Camera Scanner or pick from Pakistani home-cooked staples to track calories.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dailyLog.meals.map((meal) => (
              <div key={meal.id} className="py-4 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  {meal.photoPreview ? (
                    <img
                      src={meal.photoPreview}
                      alt={meal.title}
                      className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-5 h-5 text-teal-700" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                      <span className="font-semibold text-teal-800">{meal.slot}</span>
                      <span aria-hidden="true">·</span>
                      <span>{meal.loggedAt}</span>
                      {meal.isEstimate && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-medium">AI camera estimate</span>
                        </>
                      )}
                    </div>
                    <h4 className="font-display font-semibold text-sm sm:text-base text-slate-900 mt-0.5 truncate">
                      {meal.title}
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {meal.items.map((i) => i.name).join(', ')}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-xs font-mono tabular-nums text-slate-700">
                      <span>{Math.round(meal.totalCalories)} kcal</span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span>P {Math.round(meal.totalProtein)}g</span>
                      <span>C {Math.round(meal.totalCarbs)}g</span>
                      <span>F {Math.round(meal.totalFat)}g</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onDeleteMeal(meal.id)}
                  aria-label={`Remove ${meal.title}`}
                  className="min-h-[44px] min-w-[44px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center shrink-0 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

const MacroProgressRow: React.FC<{
  label: string;
  current: number;
  target: number;
  colorClass: string;
}> = ({ label, current, target, colorClass }) => {
  const pct = Math.min(100, Math.round((current / Math.max(target, 1)) * 100));
  return (
    <div>
      <div className="flex items-center justify-between text-xs mb-1">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="font-mono tabular-nums text-slate-900 font-semibold">
          {current}g <span className="text-slate-400 font-normal">/ {target}g</span>
        </span>
      </div>
      <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
        <div className={`h-full rounded-full transition-all ${colorClass}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
};
