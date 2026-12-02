import React, { useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronUp,
  Loader2,
  Plus,
  RefreshCw,
  UtensilsCrossed,
} from 'lucide-react';
import type {
  CalculatedTargets,
  DietMeal,
  LoggedMeal,
  UserProfile,
  WeeklyDietPlan,
} from '../types/fitness';

interface Props {
  profile: UserProfile;
  targets: CalculatedTargets;
  dietPlan: WeeklyDietPlan;
  onUpdateDietPlan: (plan: WeeklyDietPlan) => void;
  onLogPlannedMeal: (meal: LoggedMeal) => void;
}

export const DietPlannerView: React.FC<Props> = ({
  profile,
  targets,
  dietPlan,
  onUpdateDietPlan,
  onLogPlannedMeal,
}) => {
  const todayDayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const [selectedDay, setSelectedDay] = useState<string>(
    dietPlan.days.some((d) => d.dayName === todayDayName) ? todayDayName : dietPlan.days[0]?.dayName || 'Monday'
  );
  const [expandedMealId, setExpandedMealId] = useState<string | null>(null);
  const [isGeneratingWeek, setIsGeneratingWeek] = useState(false);
  const [replacingMealId, setReplacingMealId] = useState<string | null>(null);
  const [swapNote, setSwapNote] = useState('');
  const [swapPromptMealId, setSwapPromptMealId] = useState<string | null>(null);
  const [loggedFeedbackId, setLoggedFeedbackId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeDay = dietPlan.days.find((d) => d.dayName === selectedDay) || dietPlan.days[0];
  const dayTotals = activeDay.meals.reduce(
    (acc, m) => ({
      calories: acc.calories + m.calories,
      protein: acc.protein + m.proteinG,
      carbs: acc.carbs + m.carbsG,
      fat: acc.fat + m.fatG,
    }),
    { calories: 0, protein: 0, carbs: 0, fat: 0 }
  );

  const handleGenerateNewWeek = async () => {
    setIsGeneratingWeek(true);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/generate-diet-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ profile, targets }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Could not generate weekly diet plan');

      const normalized: WeeklyDietPlan = {
        generatedAt: new Date().toISOString(),
        weeklyTheme: data.weeklyTheme || 'Personalized Weekly Meal Plan',
        days: (data.days || []).map((day: { dayName: string; meals: DietMeal[] }, dIdx: number) => ({
          dayName: day.dayName,
          meals: (day.meals || []).map((m, mIdx) => ({
            ...m,
            id: m.id || `${day.dayName}-${dIdx}-${mIdx}-${Date.now()}`,
          })),
        })),
      };

      if (normalized.days.length > 0) {
        onUpdateDietPlan(normalized);
        setSelectedDay(normalized.days[0].dayName);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to generate new diet plan');
    } finally {
      setIsGeneratingWeek(false);
    }
  };

  const handleReplaceMeal = async (meal: DietMeal, customPreference?: string) => {
    setReplacingMealId(meal.id);
    setErrorMsg(null);
    try {
      const resp = await fetch('/api/ai/replace-meal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          targets,
          dayName: activeDay.dayName,
          slot: meal.slot,
          currentMeal: meal,
          preferenceNote: customPreference || swapNote,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Failed to replace meal');

      const updatedDays = dietPlan.days.map((day) => {
        if (day.dayName !== activeDay.dayName) return day;
        return {
          ...day,
          meals: day.meals.map((m) =>
            m.id === meal.id
              ? {
                  ...data,
                  id: `${meal.id}-swap-${Date.now()}`,
                  slot: meal.slot,
                }
              : m
          ),
        };
      });

      onUpdateDietPlan({ ...dietPlan, days: updatedDays });
      setSwapPromptMealId(null);
      setSwapNote('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not swap meal');
    } finally {
      setReplacingMealId(null);
    }
  };

  const handleQuickLog = (meal: DietMeal) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    onLogPlannedMeal({
      id: `planlog-${Date.now()}`,
      slot: meal.slot,
      title: meal.foodName,
      loggedAt: nowTime,
      source: 'plan',
      isEstimate: false,
      items: [
        {
          id: `item-${Date.now()}`,
          name: meal.foodName,
          portionSize: meal.portionSize,
          calories: meal.calories,
          proteinG: meal.proteinG,
          carbsG: meal.carbsG,
          fatG: meal.fatG,
          fiberG: meal.fiberG,
          ingredients: meal.ingredients,
        },
      ],
      totalCalories: meal.calories,
      totalProtein: meal.proteinG,
      totalCarbs: meal.carbsG,
      totalFat: meal.fatG,
      totalFiber: meal.fiberG,
    });
    setLoggedFeedbackId(meal.id);
    setTimeout(() => setLoggedFeedbackId(null), 1800);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-teal-800">{dietPlan.weeklyTheme}</p>
          <h1 className="font-display text-2xl font-bold text-slate-900 mt-0.5">
            Personalized Diet Planner
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Target {targets.calorieTarget} kcal · P {targets.proteinG}g · C {targets.carbsG}g · F {targets.fatG}g
          </p>
        </div>

        <button
          type="button"
          onClick={handleGenerateNewWeek}
          disabled={isGeneratingWeek}
          className="min-h-[44px] px-5 py-2.5 rounded-xl bg-teal-700 text-white text-xs sm:text-sm font-semibold hover:bg-teal-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0"
        >
          {isGeneratingWeek ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
          {isGeneratingWeek ? 'Creating Weekly Menu...' : 'Generate New Weekly Plan'}
        </button>
      </div>

      {errorMsg && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Day Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {dietPlan.days.map((day) => {
          const active = day.dayName === activeDay.dayName;
          return (
            <button
              key={day.dayName}
              type="button"
              onClick={() => setSelectedDay(day.dayName)}
              className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {day.dayName}
            </button>
          );
        })}
      </div>

      {/* Day Nutrition Totals Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <UtensilsCrossed className="w-4 h-4 text-teal-700" />
          <span className="text-sm font-semibold text-slate-900">{activeDay.dayName} Plan Total</span>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs font-mono tabular-nums text-slate-700">
          <span className="font-bold text-teal-800">{Math.round(dayTotals.calories)} kcal</span>
          <span>Protein {Math.round(dayTotals.protein)}g</span>
          <span>Carbs {Math.round(dayTotals.carbs)}g</span>
          <span>Fat {Math.round(dayTotals.fat)}g</span>
        </div>
      </div>

      {/* 5 Meal Cards */}
      <div className="space-y-4">
        {activeDay.meals.map((meal) => {
          const isExpanded = expandedMealId === meal.id;
          const isSwapping = replacingMealId === meal.id;
          const isLogged = loggedFeedbackId === meal.id;

          return (
            <div key={meal.id} className="rounded-3xl border border-slate-200 bg-white p-5 transition-colors">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-semibold text-teal-800">{meal.slot}</span>
                    <span aria-hidden="true">·</span>
                    <span>{meal.portionSize}</span>
                  </div>
                  <h3 className="font-display font-bold text-base sm:text-lg text-slate-900">
                    {meal.foodName}
                  </h3>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-slate-700 pt-0.5">
                    <span className="font-semibold text-slate-900">{meal.calories} kcal</span>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span>P {meal.proteinG}g</span>
                    <span>C {meal.carbsG}g</span>
                    <span>F {meal.fatG}g</span>
                    <span>Fib {meal.fiberG}g</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleQuickLog(meal)}
                    className={`min-h-[44px] px-4 rounded-xl text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                      isLogged
                        ? 'bg-emerald-600 text-white'
                        : 'bg-teal-700 text-white hover:bg-teal-800'
                    }`}
                  >
                    {isLogged ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
                    {isLogged ? 'Logged' : 'Log Meal'}
                  </button>
                  <button
                    type="button"
                    disabled={isSwapping}
                    onClick={() =>
                      setSwapPromptMealId(swapPromptMealId === meal.id ? null : meal.id)
                    }
                    className="min-h-[44px] px-3.5 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5"
                  >
                    {isSwapping ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => setExpandedMealId(isExpanded ? null : meal.id)}
                    aria-label="Toggle recipe and alternatives"
                    className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Custom Swap Bar */}
              {swapPromptMealId === meal.id && (
                <div className="mt-4 pt-4 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                  <input
                    type="text"
                    value={swapNote}
                    onChange={(e) => setSwapNote(e.target.value)}
                    placeholder="Optional preference (e.g. vegetarian daal, quick 5-min, low-carb)"
                    className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                  <button
                    type="button"
                    disabled={isSwapping}
                    onClick={() => handleReplaceMeal(meal)}
                    className="min-h-[44px] px-5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap"
                  >
                    {isSwapping ? 'Finding Match...' : 'Swap Within Targets'}
                  </button>
                </div>
              )}

              {/* Expanded Ingredients, Instructions & Alternatives */}
              {isExpanded && (
                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1.5">Ingredients</h4>
                    <ul className="space-y-1 text-slate-600 list-disc pl-4">
                      {meal.ingredients.map((ing, i) => (
                        <li key={i}>{ing}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1.5">Cooking Instructions</h4>
                    <p className="text-slate-600 leading-relaxed">{meal.cookingInstructions}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-slate-900 mb-1.5">Alternative Options (1-Tap Swap)</h4>
                    <div className="space-y-2">
                      {meal.alternatives.map((alt, i) => (
                        <button
                          key={i}
                          type="button"
                          disabled={isSwapping}
                          onClick={() => handleReplaceMeal(meal, `Use this alternative: ${alt}`)}
                          className="w-full text-left min-h-[40px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700 hover:bg-teal-50 hover:border-teal-700/30 transition-colors"
                        >
                          Swap to: {alt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
