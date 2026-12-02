import type {
  CoachMessage,
  DailyLog,
  MeasurementEntry,
  ProgressPhoto,
  UserProfile,
  WeeklyAIReport,
  WeeklyDietPlan,
  WeeklyWorkoutPlan,
  WeightEntry,
} from '../types/fitness';

const KEYS = {
  PROFILE: 'herfit_profile_v1',
  DAILY_LOGS: 'herfit_daily_logs_v1',
  DIET_PLAN: 'herfit_diet_plan_v1',
  WORKOUT_PLAN: 'herfit_workout_plan_v1',
  WEIGHT_HISTORY: 'herfit_weight_history_v1',
  MEASUREMENTS: 'herfit_measurements_v1',
  WEEKLY_REPORT: 'herfit_weekly_report_v1',
  COACH_MESSAGES: 'herfit_coach_messages_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota exceptions cleanly
  }
}

export const defaultProfile: UserProfile = {
  name: '',
  age: 29,
  heightCm: 162,
  currentWeightKg: 66,
  targetWeightKg: 58,
  gender: 'female',
  experience: 'beginner',
  mainGoal: 'fat_loss',
  activityLevel: 'light',
  gymDaysPerWeek: 4,
  workoutDurationMin: 45,
  dietaryPreference: 'non_vegetarian',
  allergies: '',
  medicalLimitations: '',
  mealTimings: 'Breakfast 8:30 AM, Lunch 1:30 PM, Dinner 8:00 PM',
  sleepSchedule: '11:00 PM – 7:00 AM (8 hrs)',
  onboardingCompleted: false,
};

export const storage = {
  getProfile: (): UserProfile => readJson<UserProfile>(KEYS.PROFILE, defaultProfile),
  saveProfile: (profile: UserProfile) => writeJson(KEYS.PROFILE, profile),

  getDailyLogs: (): Record<string, DailyLog> => readJson<Record<string, DailyLog>>(KEYS.DAILY_LOGS, {}),
  saveDailyLogs: (logs: Record<string, DailyLog>) => writeJson(KEYS.DAILY_LOGS, logs),

  getDietPlan: (): WeeklyDietPlan | null => readJson<WeeklyDietPlan | null>(KEYS.DIET_PLAN, null),
  saveDietPlan: (plan: WeeklyDietPlan) => writeJson(KEYS.DIET_PLAN, plan),

  getWorkoutPlan: (): WeeklyWorkoutPlan | null => readJson<WeeklyWorkoutPlan | null>(KEYS.WORKOUT_PLAN, null),
  saveWorkoutPlan: (plan: WeeklyWorkoutPlan) => writeJson(KEYS.WORKOUT_PLAN, plan),

  getWeightHistory: (): WeightEntry[] => readJson<WeightEntry[]>(KEYS.WEIGHT_HISTORY, []),
  saveWeightHistory: (items: WeightEntry[]) => writeJson(KEYS.WEIGHT_HISTORY, items),

  getMeasurements: (): MeasurementEntry[] => readJson<MeasurementEntry[]>(KEYS.MEASUREMENTS, []),
  saveMeasurements: (items: MeasurementEntry[]) => writeJson(KEYS.MEASUREMENTS, items),

  getWeeklyReport: (): WeeklyAIReport | null => readJson<WeeklyAIReport | null>(KEYS.WEEKLY_REPORT, null),
  saveWeeklyReport: (report: WeeklyAIReport) => writeJson(KEYS.WEEKLY_REPORT, report),

  getCoachMessages: (): CoachMessage[] => readJson<CoachMessage[]>(KEYS.COACH_MESSAGES, []),
  saveCoachMessages: (messages: CoachMessage[]) => writeJson(KEYS.COACH_MESSAGES, messages.slice(-30)),
};

// Private local IndexedDB storage for progress photos (never leaves device)
const DB_NAME = 'herfit_private_media';
const STORE_NAME = 'progress_photos';

function openPhotoDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function getPrivateProgressPhotos(): Promise<ProgressPhoto[]> {
  try {
    const db = await openPhotoDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as ProgressPhoto[]).sort((a, b) => b.date.localeCompare(a.date)));
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function savePrivateProgressPhoto(photo: ProgressPhoto): Promise<void> {
  const db = await openPhotoDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(photo);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function deletePrivateProgressPhoto(id: string): Promise<void> {
  const db = await openPhotoDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}
