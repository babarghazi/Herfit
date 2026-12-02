import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Info } from 'lucide-react';
import type {
  ActivityLevel,
  DietaryPreference,
  FitnessExperience,
  GenderOption,
  MainGoal,
  UserProfile,
} from '../types/fitness';
import { calculateProfileTargets } from '../utils/calculations';

interface Props {
  initialProfile: UserProfile;
  isEditing?: boolean;
  onComplete: (profile: UserProfile) => void;
  onCancel?: () => void;
}

const HERO_IMG = '/src/assets/images/hero_wellness_studio_1794645566017.jpg';

export const OnboardingFlow: React.FC<Props> = ({
  initialProfile,
  isEditing = false,
  onComplete,
  onCancel,
}) => {
  const [step, setStep] = useState<number>(1);
  const [form, setForm] = useState<UserProfile>(initialProfile);
  const [imgError, setImgError] = useState(false);

  const targets = useMemo(() => calculateProfileTargets(form), [form]);

  const update = <K extends keyof UserProfile>(key: K, value: UserProfile[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const totalSteps = 4;

  const handleFinish = () => {
    onComplete({ ...form, onboardingCompleted: true });
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col">
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left editorial visual column */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-3xl overflow-hidden border border-slate-200 bg-white">
            <div className="relative h-52 sm:h-64 lg:h-full min-h-[260px] bg-teal-900">
              {!imgError ? (
                <img
                  src={HERO_IMG}
                  alt="Sunlit personal fitness and wellness studio"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-teal-800 to-slate-900 flex items-center justify-center p-8 text-white">
                  <span className="font-display text-2xl font-bold">HerFit AI</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-900/35 to-transparent flex flex-col justify-end p-6 sm:p-8 text-white">
                <p className="text-xs font-medium text-teal-200 tracking-wide">
                  Personal Nutrition &amp; Strength Coach
                </p>
                <h1 className="font-display text-2xl sm:text-3xl font-bold mt-1.5 leading-tight text-balance">
                  Built around your body, home meals, and recovery.
                </h1>
                <p className="text-sm text-slate-200 mt-2 leading-relaxed max-w-md">
                  Personalized Pakistani &amp; everyday meal planning, camera calorie estimation, and an adaptive weekly gym split.
                </p>
              </div>
            </div>
          </div>

          {/* Right questionnaire column */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
                <div>
                  <p className="text-xs font-medium text-teal-700">
                    Step {step} of {totalSteps}
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-0.5">
                    {step === 1 && 'Body Measurements & Baseline'}
                    {step === 2 && 'Fitness Goals & Gym Schedule'}
                    {step === 3 && 'Diet, Lifestyle & Limitations'}
                    {step === 4 && 'Your Personalized Targets'}
                  </h2>
                </div>
                {isEditing && onCancel && (
                  <button
                    type="button"
                    onClick={onCancel}
                    className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Cancel
                  </button>
                )}
              </div>

              {/* Progress indicator bar */}
              <div className="grid grid-cols-4 gap-2 mt-5 mb-6" aria-hidden="true">
                {[1, 2, 3, 4].map((idx) => (
                  <div
                    key={idx}
                    className={`h-1.5 rounded-full transition-colors ${
                      idx <= step ? 'bg-teal-700' : 'bg-slate-200'
                    }`}
                  />
                ))}
              </div>

              {/* STEP 1: Body Measurements */}
              {step === 1 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">First Name</span>
                      <input
                        type="text"
                        value={form.name}
                        onChange={(e) => update('name', e.target.value)}
                        placeholder="e.g. Ayesha"
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Gender</span>
                      <select
                        value={form.gender}
                        onChange={(e) => update('gender', e.target.value as GenderOption)}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value="female">Female</option>
                        <option value="male">Male</option>
                        <option value="other">Prefer not to say</option>
                      </select>
                    </label>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Age (yrs)</span>
                      <input
                        type="number"
                        min={16}
                        max={90}
                        value={form.age}
                        onChange={(e) => update('age', Math.max(16, Number(e.target.value) || 18))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Height (cm)</span>
                      <input
                        type="number"
                        min={120}
                        max={220}
                        value={form.heightCm}
                        onChange={(e) => update('heightCm', Math.max(120, Number(e.target.value) || 160))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Current (kg)</span>
                      <input
                        type="number"
                        step="0.5"
                        min={35}
                        max={200}
                        value={form.currentWeightKg}
                        onChange={(e) => update('currentWeightKg', Math.max(35, Number(e.target.value) || 60))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Target (kg)</span>
                      <input
                        type="number"
                        step="0.5"
                        min={35}
                        max={180}
                        value={form.targetWeightKg}
                        onChange={(e) => update('targetWeightKg', Math.max(35, Number(e.target.value) || 55))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Daily Activity Level (Outside Gym)</span>
                    <select
                      value={form.activityLevel}
                      onChange={(e) => update('activityLevel', e.target.value as ActivityLevel)}
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                    >
                      <option value="sedentary">Sedentary — mostly desk / home rest (&lt;4,000 steps)</option>
                      <option value="light">Lightly active — household tasks &amp; short walks (5,000–7,000 steps)</option>
                      <option value="moderate">Moderately active — brisk walks &amp; regular movement (8,000+ steps)</option>
                      <option value="active">Active — on feet most of the day</option>
                      <option value="very_active">Very active — demanding physical routine</option>
                    </select>
                  </label>
                </div>
              )}

              {/* STEP 2: Fitness Goals & Gym Availability */}
              {step === 2 && (
                <div className="space-y-5">
                  <div>
                    <span className="text-xs font-semibold text-slate-700 block mb-2">Main Goal</span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {(
                        [
                          ['fat_loss', 'Fat Loss', 'Preserve lean muscle while leaning down'],
                          ['weight_loss', 'Weight Loss', 'Steady sustainable calorie deficit'],
                          ['toning', 'Body Toning', 'Shape glutes, core, and posture'],
                          ['muscle_building', 'Muscle Building', 'Strength & lean muscle gain'],
                          ['general_fitness', 'General Fitness', 'Energy, mobility & heart health'],
                        ] as Array<[MainGoal, string, string]>
                      ).map(([val, label, desc]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => update('mainGoal', val)}
                          className={`min-h-[56px] text-left rounded-xl border p-3.5 transition-colors ${
                            form.mainGoal === val
                              ? 'border-teal-700 bg-teal-50/70 text-teal-950'
                              : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                          }`}
                        >
                          <div className="text-sm font-semibold">{label}</div>
                          <div className="text-xs text-slate-600 mt-0.5">{desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="text-xs font-semibold text-slate-700 block mb-2">Fitness Experience</span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['beginner', 'Beginner'],
                          ['intermediate', 'Intermediate'],
                          ['advanced', 'Advanced'],
                        ] as Array<[FitnessExperience, string]>
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => update('experience', val)}
                          className={`min-h-[44px] rounded-xl border text-xs sm:text-sm font-semibold transition-colors ${
                            form.experience === val
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Gym Availability (Days / Week)</span>
                      <select
                        value={form.gymDaysPerWeek}
                        onChange={(e) => update('gymDaysPerWeek', Number(e.target.value))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value={2}>2 days / week</option>
                        <option value={3}>3 days / week</option>
                        <option value={4}>4 days / week</option>
                        <option value={5}>5 days / week</option>
                        <option value={6}>6 days / week</option>
                      </select>
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Workout Duration</span>
                      <select
                        value={form.workoutDurationMin}
                        onChange={(e) => update('workoutDurationMin', Number(e.target.value))}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-teal-700"
                      >
                        <option value={30}>30 minutes</option>
                        <option value={45}>45 minutes</option>
                        <option value={60}>60 minutes</option>
                        <option value={75}>75 minutes</option>
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 3: Dietary Preferences & Health Notes */}
              {step === 3 && (
                <div className="space-y-4">
                  <div>
                    <span className="text-xs font-semibold text-slate-700 block mb-2">Dietary Preference</span>
                    <div className="grid grid-cols-3 gap-2.5">
                      {(
                        [
                          ['non_vegetarian', 'Non-Vegetarian'],
                          ['vegetarian', 'Vegetarian'],
                          ['eggetarian', 'Veg + Eggs'],
                        ] as Array<[DietaryPreference, string]>
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          type="button"
                          onClick={() => update('dietaryPreference', val)}
                          className={`min-h-[44px] rounded-xl border px-2 text-xs sm:text-sm font-semibold transition-colors ${
                            form.dietaryPreference === val
                              ? 'border-teal-700 bg-teal-700 text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Food Allergies or Intolerances</span>
                    <input
                      type="text"
                      value={form.allergies}
                      onChange={(e) => update('allergies', e.target.value)}
                      placeholder="e.g. Lactose intolerant, peanuts, gluten, or leave blank"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </label>

                  <label className="block">
                    <span className="text-xs font-semibold text-slate-700">Medical or Physical Limitations</span>
                    <input
                      type="text"
                      value={form.medicalLimitations}
                      onChange={(e) => update('medicalLimitations', e.target.value)}
                      placeholder="e.g. Mild knee sensitivity, lower back care, PCOS, or none"
                      className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                    />
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Preferred Meal Timings</span>
                      <input
                        type="text"
                        value={form.mealTimings}
                        onChange={(e) => update('mealTimings', e.target.value)}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-slate-700">Sleep Schedule</span>
                      <input
                        type="text"
                        value={form.sleepSchedule}
                        onChange={(e) => update('sleepSchedule', e.target.value)}
                        className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-700"
                      />
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 4: Calculated Summary & BMI Screening Explanation */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                      <div className="text-xs text-slate-600">Estimated BMI</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {targets.bmi}
                      </div>
                      <div className="text-xs font-medium text-teal-800 mt-0.5">{targets.bmiCategory}</div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4">
                      <div className="text-xs text-slate-600">Maintenance Calories</div>
                      <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                        {targets.maintenanceCalories.toLocaleString()}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">kcal / day</div>
                    </div>
                    <div className="col-span-2 sm:col-span-1 rounded-2xl bg-teal-700 text-white p-4">
                      <div className="text-xs text-teal-100">Daily Calorie Target</div>
                      <div className="text-2xl font-bold font-mono tabular-nums mt-1">
                        {targets.calorieTarget.toLocaleString()}
                      </div>
                      <div className="text-xs text-teal-100 mt-0.5">kcal / day</div>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 grid grid-cols-4 gap-3 text-center">
                    <div>
                      <div className="text-xs text-slate-600">Protein</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-teal-800 mt-0.5">
                        {targets.proteinG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-600">Carbs</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-amber-700 mt-0.5">
                        {targets.carbsG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-600">Fat</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-rose-700 mt-0.5">
                        {targets.fatG}g
                      </div>
                    </div>
                    <div>
                      <div className="text-xs text-slate-600">Water</div>
                      <div className="text-lg font-bold font-mono tabular-nums text-slate-800 mt-0.5">
                        {(targets.waterTargetMl / 1000).toFixed(1)}L
                      </div>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 flex items-start gap-3">
                    <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-xs text-amber-950 leading-relaxed">
                      <strong>About BMI:</strong> Body Mass Index ({targets.bmi}) is only a general screening measure based on height and weight. It does not measure body fat distribution, muscle tone, or individual health markers, and serves strictly as one reference alongside waist measurements, strength, and energy levels.
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Footer Navigation */}
            <div className="flex items-center justify-between gap-4 pt-6 mt-6 border-t border-slate-100">
              <button
                type="button"
                disabled={step === 1}
                onClick={() => setStep((s) => Math.max(1, s - 1))}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>

              {step < totalSteps ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => Math.min(totalSteps, s + 1))}
                  className="min-h-[44px] px-6 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center gap-1.5"
                >
                  Continue
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleFinish}
                  className="min-h-[44px] px-6 py-2 rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  {isEditing ? 'Save Updated Plan' : 'Create My Personal Plan'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
