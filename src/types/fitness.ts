export type GenderOption = 'female' | 'male' | 'other';
export type FitnessExperience = 'beginner' | 'intermediate' | 'advanced';
export type MainGoal = 'weight_loss' | 'fat_loss' | 'muscle_building' | 'toning' | 'general_fitness';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'very_active';
export type DietaryPreference = 'non_vegetarian' | 'vegetarian' | 'eggetarian';
export type MealSlot = 'Breakfast' | 'Morning Snack' | 'Lunch' | 'Evening Snack' | 'Dinner';

export interface UserProfile {
  name: string;
  age: number;
  heightCm: number;
  currentWeightKg: number;
  targetWeightKg: number;
  gender: GenderOption;
  experience: FitnessExperience;
  mainGoal: MainGoal;
  activityLevel: ActivityLevel;
  gymDaysPerWeek: number;
  workoutDurationMin: number;
  dietaryPreference: DietaryPreference;
  allergies: string;
  medicalLimitations: string;
  mealTimings: string;
  sleepSchedule: string;
  onboardingCompleted: boolean;
}

export interface CalculatedTargets {
  bmi: number;
  bmiCategory: string;
  bmr: number;
  maintenanceCalories: number;
  calorieTarget: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  waterTargetMl: number;
  stepsTarget: number;
}

export interface FoodItem {
  id: string;
  name: string;
  portionSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  ingredients?: string[];
  isEstimate?: boolean;
}

export interface LoggedMeal {
  id: string;
  slot: MealSlot;
  title: string;
  loggedAt: string;
  source: 'camera' | 'manual' | 'plan';
  isEstimate: boolean;
  confidenceNote?: string;
  photoPreview?: string;
  items: FoodItem[];
  totalCalories: number;
  totalProtein: number;
  totalCarbs: number;
  totalFat: number;
  totalFiber: number;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  meals: LoggedMeal[];
  waterMl: number;
  steps: number;
  exerciseCalories: number;
}

export interface DietMeal {
  id: string;
  slot: MealSlot;
  foodName: string;
  portionSize: string;
  calories: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  fiberG: number;
  ingredients: string[];
  cookingInstructions: string;
  alternatives: string[];
}

export interface DayDietPlan {
  dayName: string;
  meals: DietMeal[];
}

export interface WeeklyDietPlan {
  generatedAt: string;
  weeklyTheme: string;
  days: DayDietPlan[];
}

export type MuscleCategory =
  | 'Legs'
  | 'Glutes'
  | 'Back'
  | 'Chest'
  | 'Shoulders'
  | 'Arms'
  | 'Abs and Core'
  | 'Cardio'
  | 'Mobility and Flexibility';

export type CameraExerciseType = 'squat' | 'lunge' | 'pushup' | 'plank' | 'glute_bridge' | 'shoulder_press';

export interface Exercise {
  id: string;
  name: string;
  category: MuscleCategory;
  targetMuscles: string[];
  postureCues: string[];
  instructions: string[];
  defaultSets: number;
  defaultReps: string;
  defaultRestSec: number;
  beginnerAlternative: string;
  illustrationKey: string;
  cameraSupported?: CameraExerciseType;
  isWarmUpOrCoolDown?: 'warmup' | 'cooldown';
}

export interface ScheduledExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSec: number;
  completed: boolean;
}

export interface WorkoutDay {
  dayName: string;
  focus: string;
  isRestDay: boolean;
  estimatedDurationMin: number;
  estimatedCaloriesBurned: number;
  primaryMuscles: string[];
  warmUpNote: string;
  coolDownNote: string;
  exercises: ScheduledExercise[];
}

export interface WeeklyWorkoutPlan {
  generatedAt: string;
  splitTitle: string;
  rationale: string;
  days: WorkoutDay[];
}

export interface WeightEntry {
  id: string;
  date: string;
  weightKg: number;
}

export interface MeasurementEntry {
  id: string;
  date: string;
  waistCm?: number;
  hipCm?: number;
  armCm?: number;
  thighCm?: number;
}

export interface ProgressPhoto {
  id: string;
  date: string;
  label: string;
  dataUrl: string;
}

export interface WeeklyAIReport {
  generatedAt: string;
  headline: string;
  summary: string;
  highlights: string[];
  adjustments: string[];
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  imagePreview?: string;
  timestamp: string;
}

export type AppTab = 'today' | 'meals' | 'scan' | 'gym' | 'progress';
