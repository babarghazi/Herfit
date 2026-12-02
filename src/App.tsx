import React, { useEffect, useMemo, useState } from 'react';
import {
  Camera,
  Dumbbell,
  Home,
  MessageSquare,
  TrendingUp,
  UtensilsCrossed,
} from 'lucide-react';
import { DailyDashboard } from './components/DailyDashboard';
import { DietPlannerView } from './components/DietPlannerView';
import { FoodScannerView } from './components/FoodScannerView';
import { GymPlannerView } from './components/GymPlannerView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProgressView } from './components/ProgressView';
import { SmartCoachModal } from './components/SmartCoachModal';
import type {
  AppTab,
  CoachMessage,
  DailyLog,
  LoggedMeal,
  MeasurementEntry,
  UserProfile,
  WeeklyAIReport,
  WeeklyDietPlan,
  WeeklyWorkoutPlan,
  WeightEntry,
} from './types/fitness';
import {
  buildFallbackDietPlan,
  buildFallbackWorkoutPlan,
  calculateProfileTargets,
  getTodayISO,
} from './utils/calculations';
import { storage } from './utils/storage';

function createEmptyDailyLog(date: string): DailyLog {
  return {
    date,
    meals: [],
    waterMl: 0,
    steps: 0,
    exerciseCalories: 0,
  };
}

export default function App() {
  const [profile, setProfile] = useState<UserProfile>(() => storage.getProfile());
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [scannerMode, setScannerMode] = useState<'camera' | 'manual'>('camera');
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayISO());
  const [coachOpen, setCoachOpen] = useState(false);

  const targets = useMemo(() => calculateProfileTargets(profile), [profile]);

  const [dailyLogs, setDailyLogs] = useState<Record<string, DailyLog>>(() => storage.getDailyLogs());
  const [dietPlan, setDietPlan] = useState<WeeklyDietPlan>(() => {
    const saved = storage.getDietPlan();
    return saved || buildFallbackDietPlan(profile, calculateProfileTargets(profile));
  });
  const [workoutPlan, setWorkoutPlan] = useState<WeeklyWorkoutPlan>(() => {
    const saved = storage.getWorkoutPlan();
    return saved || buildFallbackWorkoutPlan(profile);
  });
  const [weightHistory, setWeightHistory] = useState<WeightEntry[]>(() => storage.getWeightHistory());
  const [measurements, setMeasurements] = useState<MeasurementEntry[]>(() => storage.getMeasurements());
  const [weeklyReport, setWeeklyReport] = useState<WeeklyAIReport | null>(() => storage.getWeeklyReport());
  const [coachMessages, setCoachMessages] = useState<CoachMessage[]>(() => storage.getCoachMessages());

  useEffect(() => {
    storage.saveProfile(profile);
  }, [profile]);

  useEffect(() => {
    storage.saveDailyLogs(dailyLogs);
  }, [dailyLogs]);

  useEffect(() => {
    storage.saveDietPlan(dietPlan);
  }, [dietPlan]);

  useEffect(() => {
    storage.saveWorkoutPlan(workoutPlan);
  }, [workoutPlan]);

  useEffect(() => {
    storage.saveWeightHistory(weightHistory);
  }, [weightHistory]);

  useEffect(() => {
    storage.saveMeasurements(measurements);
  }, [measurements]);

  useEffect(() => {
    if (weeklyReport) storage.saveWeeklyReport(weeklyReport);
  }, [weeklyReport]);

  useEffect(() => {
    storage.saveCoachMessages(coachMessages);
  }, [coachMessages]);

  const currentLog = dailyLogs[selectedDate] || createEmptyDailyLog(selectedDate);

  const updateCurrentDayLog = (updater: (log: DailyLog) => DailyLog) => {
    setDailyLogs((prev) => {
      const base = prev[selectedDate] || createEmptyDailyLog(selectedDate);
      return { ...prev, [selectedDate]: updater(base) };
    });
  };

  const handleCompleteOnboarding = (updatedProfile: UserProfile) => {
    const nextTargets = calculateProfileTargets(updatedProfile);
    setProfile(updatedProfile);
    setDietPlan(buildFallbackDietPlan(updatedProfile, nextTargets));
    setWorkoutPlan(buildFallbackWorkoutPlan(updatedProfile));

    if (weightHistory.length === 0) {
      setWeightHistory([
        {
          id: `wt-${Date.now()}`,
          date: getTodayISO(),
          weightKg: updatedProfile.currentWeightKg,
        },
      ]);
    }
    setIsEditingProfile(false);
    setActiveTab('today');
  };

  const handleSaveMeal = (meal: LoggedMeal) => {
    updateCurrentDayLog((log) => ({
      ...log,
      meals: [meal, ...log.meals],
    }));
    setActiveTab('today');
  };

  const handleLogPlannedMeal = (meal: LoggedMeal) => {
    const today = getTodayISO();
    setSelectedDate(today);
    setDailyLogs((prev) => {
      const base = prev[today] || createEmptyDailyLog(today);
      return {
        ...prev,
        [today]: {
          ...base,
          meals: [meal, ...base.meals],
        },
      };
    });
  };

  const handleDeleteMeal = (mealId: string) => {
    updateCurrentDayLog((log) => ({
      ...log,
      meals: log.meals.filter((m) => m.id !== mealId),
    }));
  };

  const handleAddWater = (deltaMl: number) => {
    updateCurrentDayLog((log) => ({
      ...log,
      waterMl: Math.max(0, log.waterMl + deltaMl),
    }));
  };

  const handleUpdateSteps = (steps: number) => {
    updateCurrentDayLog((log) => ({
      ...log,
      steps: Math.max(0, steps),
    }));
  };

  const handleUpdateExerciseCalories = (kcal: number) => {
    updateCurrentDayLog((log) => ({
      ...log,
      exerciseCalories: Math.max(0, kcal),
    }));
  };

  const handleAddWeight = (weightKg: number) => {
    const today = getTodayISO();
    setWeightHistory((prev) => [
      ...prev,
      { id: `wt-${Date.now()}`, date: today, weightKg },
    ]);
    setProfile((prev) => ({ ...prev, currentWeightKg: weightKg }));
  };

  const handleAddMeasurement = (entry: Omit<MeasurementEntry, 'id'>) => {
    setMeasurements((prev) => [...prev, { ...entry, id: `meas-${Date.now()}` }]);
  };

  if (!profile.onboardingCompleted || isEditingProfile) {
    return (
      <OnboardingFlow
        initialProfile={profile}
        isEditing={isEditingProfile}
        onComplete={handleCompleteOnboarding}
        onCancel={isEditingProfile ? () => setIsEditingProfile(false) : undefined}
      />
    );
  }

  const todayName = new Date().toLocaleDateString('en-US', { weekday: 'long' });
  const todayWorkout = workoutPlan.days.find((d) => d.dayName === todayName);
  const todayLog = dailyLogs[getTodayISO()] || createEmptyDailyLog(getTodayISO());

  const navItems: Array<{ id: AppTab; label: string; mobileLabel: string; icon: React.ReactNode }> = [
    { id: 'today', label: 'Today', mobileLabel: 'Today', icon: <Home className="w-5 h-5" /> },
    { id: 'meals', label: 'Meal Plan', mobileLabel: 'Meals', icon: <UtensilsCrossed className="w-5 h-5" /> },
    { id: 'scan', label: 'Food Scanner', mobileLabel: 'Scan', icon: <Camera className="w-5 h-5" /> },
    { id: 'gym', label: 'Gym & Form', mobileLabel: 'Gym', icon: <Dumbbell className="w-5 h-5" /> },
    { id: 'progress', label: 'Progress', mobileLabel: 'Progress', icon: <TrendingUp className="w-5 h-5" /> },
  ];

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#111827] flex flex-col">
      {/* Sticky Top App Bar (3-zone contract on desktop, compact 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('today')}
            className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 text-left"
          >
            HerFit AI
          </button>

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-teal-700 text-teal-800 font-semibold'
                      : 'border-transparent text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setCoachOpen(true)}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-700 text-white text-xs font-semibold hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Ask Coach
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 pb-24 lg:pb-10">
        {activeTab === 'today' && (
          <DailyDashboard
            profile={profile}
            targets={targets}
            selectedDate={selectedDate}
            onSelectDate={setSelectedDate}
            dailyLog={currentLog}
            workoutPlan={workoutPlan}
            onAddWater={handleAddWater}
            onUpdateSteps={handleUpdateSteps}
            onUpdateExerciseCalories={handleUpdateExerciseCalories}
            onDeleteMeal={handleDeleteMeal}
            onOpenScanner={(mode = 'camera') => {
              setScannerMode(mode);
              setActiveTab('scan');
            }}
            onOpenGym={() => setActiveTab('gym')}
            onOpenCoach={() => setCoachOpen(true)}
          />
        )}

        {activeTab === 'meals' && (
          <DietPlannerView
            profile={profile}
            targets={targets}
            dietPlan={dietPlan}
            onUpdateDietPlan={setDietPlan}
            onLogPlannedMeal={handleLogPlannedMeal}
          />
        )}

        {activeTab === 'scan' && (
          <FoodScannerView
            key={scannerMode}
            initialMode={scannerMode}
            onSaveMeal={handleSaveMeal}
            onCancel={() => setActiveTab('today')}
          />
        )}

        {activeTab === 'gym' && (
          <GymPlannerView
            profile={profile}
            workoutPlan={workoutPlan}
            onUpdateWorkoutPlan={setWorkoutPlan}
            onSyncWorkoutCalories={handleUpdateExerciseCalories}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            profile={profile}
            targets={targets}
            weightHistory={weightHistory}
            measurements={measurements}
            dailyLogs={dailyLogs}
            workoutPlan={workoutPlan}
            weeklyReport={weeklyReport}
            onAddWeight={handleAddWeight}
            onAddMeasurement={handleAddMeasurement}
            onSaveWeeklyReport={setWeeklyReport}
            onEditProfile={() => setIsEditingProfile(true)}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Tab Bar (Thumb Zone, 64px height) */}
      <nav
        aria-label="Primary mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe bg-white/95 backdrop-blur-md border-t border-slate-200 grid grid-cols-5 items-center"
      >
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (item.id === 'scan') setScannerMode('camera');
                setActiveTab(item.id);
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center transition-colors ${
                active ? 'text-teal-700 font-semibold' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span className="text-[11px] tracking-tight mt-0.5">{item.mobileLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Smart AI Coach Drawer */}
      <SmartCoachModal
        isOpen={coachOpen}
        onClose={() => setCoachOpen(false)}
        profile={profile}
        targets={targets}
        todayLog={todayLog}
        todayWorkout={todayWorkout}
        messages={coachMessages}
        onUpdateMessages={setCoachMessages}
      />

      <OfflineIndicator />
    </div>
  );
}
