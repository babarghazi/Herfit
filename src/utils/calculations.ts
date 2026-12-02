import type {
  CalculatedTargets,
  DayDietPlan,
  DietMeal,
  UserProfile,
  WeeklyDietPlan,
  WeeklyWorkoutPlan,
  WorkoutDay,
} from '../types/fitness';

export function calculateProfileTargets(profile: UserProfile): CalculatedTargets {
  const heightM = Math.max(profile.heightCm, 100) / 100;
  const bmi = Number((profile.currentWeightKg / (heightM * heightM)).toFixed(1));

  let bmiCategory = 'Normal range';
  if (bmi < 18.5) bmiCategory = 'Underweight range';
  else if (bmi < 25) bmiCategory = 'Normal range';
  else if (bmi < 30) bmiCategory = 'Overweight range';
  else bmiCategory = 'Obese range';

  // Mifflin-St Jeor equation
  const genderOffset = profile.gender === 'male' ? 5 : -161;
  const bmr = Math.round(
    10 * profile.currentWeightKg + 6.25 * profile.heightCm - 5 * profile.age + genderOffset
  );

  const activityMultiplierMap: Record<UserProfile['activityLevel'], number> = {
    sedentary: 1.2,
    light: 1.375,
    moderate: 1.55,
    active: 1.725,
    very_active: 1.9,
  };

  const maintenanceCalories = Math.round(bmr * (activityMultiplierMap[profile.activityLevel] || 1.375));

  let delta = 0;
  if (profile.mainGoal === 'weight_loss' || profile.mainGoal === 'fat_loss') {
    delta = -400;
  } else if (profile.mainGoal === 'muscle_building') {
    delta = 220;
  } else if (profile.mainGoal === 'toning') {
    delta = -150;
  }

  // Safe minimum calorie floor
  const minFloor = profile.gender === 'male' ? 1500 : 1250;
  const calorieTarget = Math.max(minFloor, maintenanceCalories + delta);

  // Protein: ~1.6g per kg target/reference weight (higher satiety & muscle retention)
  const refWeight =
    profile.mainGoal === 'weight_loss' || profile.mainGoal === 'fat_loss'
      ? Math.max(profile.targetWeightKg, profile.currentWeightKg * 0.85)
      : profile.currentWeightKg;
  const proteinG = Math.round(Math.min(Math.max(refWeight * 1.65, 75), 160));
  const fatG = Math.round((calorieTarget * 0.28) / 9);
  const remainingCalories = Math.max(calorieTarget - proteinG * 4 - fatG * 9, 200);
  const carbsG = Math.round(remainingCalories / 4);
  const fiberG = Math.round((calorieTarget / 1000) * 14);
  const waterTargetMl = Math.round(Math.min(Math.max(profile.currentWeightKg * 35, 2000), 3500));
  const stepsTarget = profile.activityLevel === 'sedentary' ? 7000 : profile.activityLevel === 'light' ? 8000 : 9500;

  return {
    bmi,
    bmiCategory,
    bmr,
    maintenanceCalories,
    calorieTarget,
    proteinG,
    carbsG,
    fatG,
    fiberG,
    waterTargetMl,
    stepsTarget,
  };
}

export function buildFallbackDietPlan(profile: UserProfile, targets: CalculatedTargets): WeeklyDietPlan {
  const isVeg = profile.dietaryPreference === 'vegetarian';
  const isEggOnly = profile.dietaryPreference === 'eggetarian';
  const scale = targets.calorieTarget / 1700;

  const s = (val: number) => Math.round(val * scale);

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const nonVegLunches: Array<Omit<DietMeal, 'id' | 'slot'>> = [
    {
      foodName: 'Grilled Chicken Tikka, 2 Whole Wheat Chapatis & Kachumber',
      portionSize: '180g chicken + 2 small chapatis + 1 bowl salad',
      calories: s(520),
      proteinG: s(40),
      carbsG: s(52),
      fatG: s(14),
      fiberG: 7,
      ingredients: ['Chicken breast/leg', 'Yogurt & lemon marinade', 'Whole wheat atta', 'Cucumber, tomato, mint raita'],
      cookingInstructions: 'Marinate chicken in yogurt, lemon, and tikka masala for 20 min, air-fry or pan-grill until juicy. Serve with dry-roasted chapatis and cucumber salad.',
      alternatives: ['1.5 cups chicken yakhni pulao + raita', '1 bowl daal masoor + 2 chapatis + boiled eggs'],
    },
    {
      foodName: 'Home-Style Chicken Karahi (Light Oil), 1.5 Roti & Raita',
      portionSize: '200g karahi + 1.5 whole wheat roti + 100g dahi',
      calories: s(510),
      proteinG: s(34),
      carbsG: s(48),
      fatG: s(18),
      fiberG: 6,
      ingredients: ['Chicken', 'Fresh tomatoes', 'Ginger-garlic', 'Green chilies', '1 tbsp oil', 'Whole wheat roti'],
      cookingInstructions: 'Simmer chicken with chopped tomatoes, ginger, and spices in 1 tbsp oil until tender. Pair with whole wheat roti and fresh mint raita.',
      alternatives: ['1 bowl palak chicken + 1.5 roti', '1 bowl chana daal + 1 chapati + grilled fish'],
    },
    {
      foodName: 'Light Chicken Biryani & Cucumber Yogurt Raita',
      portionSize: '1 measured cup biryani (260g) + 150g raita',
      calories: s(530),
      proteinG: s(28),
      carbsG: s(60),
      fatG: s(17),
      fiberG: 4,
      ingredients: ['Basmati rice', 'Lean chicken pieces', 'Yogurt', 'Whole spices', 'Cucumber & mint'],
      cookingInstructions: 'Layer cooked lean chicken masala with parboiled basmati rice using minimal oil and steam for 15 minutes. Balance with generous cooling raita.',
      alternatives: ['1 cup steamed rice + chicken salan + salad', '2 chapatis + qeema matar (light oil)'],
    },
  ];

  const vegLunches: Array<Omit<DietMeal, 'id' | 'slot'>> = [
    {
      foodName: 'Daal Masoor & Moong Bowl, 2 Chapatis & Kachumber Salad',
      portionSize: '1.5 bowls daal + 2 medium chapatis + salad',
      calories: s(490),
      proteinG: s(22),
      carbsG: s(74),
      fatG: s(10),
      fiberG: 12,
      ingredients: ['Mixed masoor/moong lentils', 'Garlic & cumin tarka (1 tsp oil)', 'Whole wheat chapatis', 'Cucumber & tomato'],
      cookingInstructions: 'Pressure-cook lentils with turmeric and tomato, finish with a 1 tsp garlic-cumin tarka. Serve with chapatis and lemon salad.',
      alternatives: ['Rajma (kidney bean) curry + 1 cup rice', 'Palak paneer + 1.5 chapati'],
    },
    {
      foodName: 'High-Protein Chana Masala, 1 Cup Basmati Rice & Dahi',
      portionSize: '1 bowl chana + 1 cup cooked rice + 120g yogurt',
      calories: s(515),
      proteinG: s(21),
      carbsG: s(78),
      fatG: s(11),
      fiberG: 11,
      ingredients: ['Chickpeas', 'Onion-tomato masala', 'Basmati rice', 'Plain yogurt'],
      cookingInstructions: 'Simmer boiled chickpeas in spiced tomato gravy until thick. Pair with measured basmati rice and plain probiotic yogurt.',
      alternatives: ['Black chana chaat + 1 whole wheat roti', 'Daal chana + bhindi sabzi + 1 chapati'],
    },
  ];

  const days: DayDietPlan[] = daysOfWeek.map((dayName, idx) => {
    const lunchPool = isVeg || isEggOnly ? vegLunches : nonVegLunches;
    const lunchBase = lunchPool[idx % lunchPool.length];

    const breakfast: DietMeal = isVeg
      ? {
          id: `${dayName}-b`,
          slot: 'Breakfast',
          foodName: idx % 2 === 0 ? 'Oats Porridge with Low-Fat Milk, Chia & Almonds' : 'Besan Chilla (2 Savory Chickpea Pancakes) & Mint Yogurt',
          portionSize: idx % 2 === 0 ? '40g oats + 250ml milk + 8 almonds' : '2 medium chillas + 120g dahi',
          calories: s(370),
          proteinG: s(17),
          carbsG: s(48),
          fatG: s(11),
          fiberG: 7,
          ingredients: idx % 2 === 0 ? ['Rolled oats', 'Low-fat milk', 'Chia seeds', 'Almonds', 'Cinnamon'] : ['Gram flour (besan)', 'Onion', 'Spinach', 'Green chili', 'Yogurt'],
          cookingInstructions: idx % 2 === 0 ? 'Simmer oats in milk for 5 minutes until creamy, top with soaked almonds and chia.' : 'Whisk besan with chopped veggies and spices, cook on a lightly brushed non-stick tawa.',
          alternatives: ['1 whole wheat chapati + low-fat paneer bhurji', 'Greek/strained dahi bowl + banana + walnuts'],
        }
      : {
          id: `${dayName}-b`,
          slot: 'Breakfast',
          foodName: idx % 2 === 0 ? '2-Egg Desi Vegetable Omelette & 1 Whole Wheat Chapati' : '2 Boiled Eggs, 1 Slice Whole Grain Toast & Warm Milk',
          portionSize: idx % 2 === 0 ? '2 eggs + 1 chapati + 1 tsp oil' : '2 eggs + 1 toast + 200ml milk',
          calories: s(360),
          proteinG: s(21),
          carbsG: s(30),
          fatG: s(16),
          fiberG: 4,
          ingredients: ['2 whole eggs', 'Onion, tomato, coriander', 'Whole wheat chapati or toast', '1 tsp cooking oil'],
          cookingInstructions: 'Whisk eggs with finely chopped onion, tomato, and coriander. Cook on medium heat with 1 tsp oil and serve hot with a thin chapati.',
          alternatives: ['Oats cooked in milk + 1 boiled egg', '1 light paratha (minimal ghee) + 2 egg whites'],
        };

    const morningSnack: DietMeal = {
      id: `${dayName}-ms`,
      slot: 'Morning Snack',
      foodName: idx % 2 === 0 ? 'Seasonal Fruit & Soaked Almonds' : 'Fresh Guava / Apple with Green Tea',
      portionSize: '1 medium fruit + 10 soaked almonds',
      calories: s(165),
      proteinG: s(4),
      carbsG: s(22),
      fatG: s(7),
      fiberG: 5,
      ingredients: ['Apple, guava, or pear', '10 soaked almonds'],
      cookingInstructions: 'Wash and slice fresh fruit; pair with overnight-soaked peeled almonds for steady mid-morning energy.',
      alternatives: ['1 small banana + 2 walnut halves', '150g plain dahi with roasted cumin'],
    };

    const lunch: DietMeal = {
      id: `${dayName}-l`,
      slot: 'Lunch',
      ...lunchBase,
    };

    const eveningSnack: DietMeal = {
      id: `${dayName}-es`,
      slot: 'Evening Snack',
      foodName: idx % 2 === 0 ? 'Roasted Black Chana & Cucumber Chaat' : 'Dahi Yogurt Bowl with Chia & Pomegranate',
      portionSize: idx % 2 === 0 ? '1 cup spiced chana chaat' : '150g yogurt + 1 tsp chia + fruit',
      calories: s(195),
      proteinG: s(10),
      carbsG: s(28),
      fatG: s(4),
      fiberG: 6,
      ingredients: idx % 2 === 0 ? ['Boiled or roasted chickpeas', 'Cucumber', 'Tomato', 'Lemon juice', 'Chaat masala'] : ['Plain yogurt', 'Chia seeds', 'Pomegranate arils'],
      cookingInstructions: idx % 2 === 0 ? 'Toss chickpeas with diced cucumber, tomato, lemon juice, and a pinch of chaat masala.' : 'Stir chia seeds into fresh yogurt and top with pomegranate.',
      alternatives: ['1 cup tea (low sugar) + 25g roasted makhana', '1 boiled egg + cucumber sticks'],
    };

    const dinner: DietMeal =
      isVeg || isEggOnly
        ? {
            id: `${dayName}-d`,
            slot: 'Dinner',
            foodName: 'Seasonal Mix Sabzi, Paneer / Tofu Cubes & 1 Whole Wheat Roti',
            portionSize: '1 bowl sabzi + 80g paneer + 1 roti',
            calories: s(450),
            proteinG: s(21),
            carbsG: s(44),
            fatG: s(18),
            fiberG: 8,
            ingredients: ['Seasonal vegetables (bhindi/zucchini/cauliflower)', 'Low-fat paneer or tofu', 'Whole wheat roti', 'Light spices'],
            cookingInstructions: 'Sauté vegetables with minimal oil and fold in lightly seared paneer cubes. Serve with 1 soft chapati.',
            alternatives: ['1.5 bowls moong daal soup + sautéed veggies', '2-egg shakshuka + 1 whole wheat roti'],
          }
        : {
            id: `${dayName}-d`,
            slot: 'Dinner',
            foodName: idx % 2 === 0 ? 'Pan-Seared Chicken / Fish Fillet, Mix Sabzi & 1 Chapati' : 'Home-Cooked Daal Masoor, 1 Chapati & 100g Grilled Chicken',
            portionSize: '150g lean protein + 1 bowl sabzi + 1 thin chapati',
            calories: s(455),
            proteinG: s(34),
            carbsG: s(38),
            fatG: s(15),
            fiberG: 7,
            ingredients: ['Boneless chicken or fish', 'Seasonal sabzi', '1 whole wheat chapati', 'Lemon & black pepper'],
            cookingInstructions: 'Season protein with lemon, garlic, and cumin, pan-sear with 1 tsp olive or canola oil alongside sautéed seasonal veggies and 1 thin chapati.',
            alternatives: ['1 bowl chicken vegetable soup + 1 chapati', '2 boiled egg whites + 1 whole egg + stir-fried veggies'],
          };

    return {
      dayName,
      meals: [breakfast, morningSnack, lunch, eveningSnack, dinner],
    };
  });

  return {
    generatedAt: new Date().toISOString(),
    weeklyTheme: 'Balanced Pakistani Home Nutrition & Steady Energy',
    days,
  };
}

export function buildFallbackWorkoutPlan(profile: UserProfile): WeeklyWorkoutPlan {
  const daysPerWeek = Math.min(Math.max(profile.gymDaysPerWeek || 4, 2), 6);
  const expScale = profile.experience === 'beginner' ? 3 : profile.experience === 'intermediate' ? 3 : 4;
  const duration = profile.workoutDurationMin || 45;

  const template7Day: WorkoutDay[] = [
    {
      dayName: 'Monday',
      focus: 'Glutes & Legs',
      isRestDay: false,
      estimatedDurationMin: duration,
      estimatedCaloriesBurned: 260,
      primaryMuscles: ['Glutes', 'Quadriceps', 'Hamstrings'],
      warmUpNote: '5 min incline walk + 90/90 hip mobility + 10 glute bridges',
      coolDownNote: "Hamstring & quad stretches + Child's pose (5 min)",
      exercises: [
        { exerciseId: 'hip-thrusts', sets: expScale, reps: '12 reps', restSec: 75, completed: false },
        { exerciseId: 'goblet-squats', sets: 3, reps: '12 reps', restSec: 75, completed: false },
        { exerciseId: 'romanian-deadlifts', sets: 3, reps: '10-12 reps', restSec: 75, completed: false },
        { exerciseId: 'hip-abductions', sets: 3, reps: '15 reps', restSec: 45, completed: false },
      ],
    },
    {
      dayName: 'Tuesday',
      focus: 'Back & Biceps',
      isRestDay: false,
      estimatedDurationMin: duration,
      estimatedCaloriesBurned: 220,
      primaryMuscles: ['Back', 'Biceps'],
      warmUpNote: '3 min rower or brisk walk + Cat-Cow + Shoulder wall angels',
      coolDownNote: 'Upper back clasp stretch + Child’s pose (4 min)',
      exercises: [
        { exerciseId: 'lat-pulldowns', sets: expScale, reps: '10-12 reps', restSec: 75, completed: false },
        { exerciseId: 'seated-cable-rows', sets: 3, reps: '12 reps', restSec: 60, completed: false },
        { exerciseId: 'dumbbell-rows', sets: 3, reps: '10 each side', restSec: 60, completed: false },
        { exerciseId: 'bicep-curls', sets: 3, reps: '12 reps', restSec: 45, completed: false },
        { exerciseId: 'hammer-curls', sets: 2, reps: '12 reps', restSec: 45, completed: false },
      ],
    },
    {
      dayName: 'Wednesday',
      focus: 'Cardio & Core',
      isRestDay: false,
      estimatedDurationMin: Math.max(30, duration - 10),
      estimatedCaloriesBurned: 240,
      primaryMuscles: ['Cardio', 'Abs and Core'],
      warmUpNote: '3 min gentle flat walk + Cat-Cow spine flow',
      coolDownNote: 'Deep breathing + Hamstring stretch',
      exercises: [
        { exerciseId: 'incline-walking', sets: 1, reps: '20 min', restSec: 0, completed: false },
        { exerciseId: 'planks', sets: 3, reps: '35 sec', restSec: 45, completed: false },
        { exerciseId: 'dead-bugs', sets: 3, reps: '10 each side', restSec: 45, completed: false },
        { exerciseId: 'reverse-crunches', sets: 3, reps: '12 reps', restSec: 45, completed: false },
      ],
    },
    {
      dayName: 'Thursday',
      focus: 'Legs & Glutes',
      isRestDay: false,
      estimatedDurationMin: duration,
      estimatedCaloriesBurned: 270,
      primaryMuscles: ['Glutes', 'Legs'],
      warmUpNote: '5 min cycling + hip circles + 12 bodyweight squats',
      coolDownNote: 'Quad & hamstring stretches (5 min)',
      exercises: [
        { exerciseId: 'squats', sets: expScale, reps: '12 reps', restSec: 75, completed: false },
        { exerciseId: 'walking-lunges', sets: 3, reps: '10 each leg', restSec: 75, completed: false },
        { exerciseId: 'glute-bridges', sets: 3, reps: '15 reps', restSec: 60, completed: false },
        { exerciseId: 'hamstring-curls', sets: 3, reps: '12 reps', restSec: 60, completed: false },
        { exerciseId: 'cable-kickbacks', sets: 3, reps: '12 each leg', restSec: 45, completed: false },
      ],
    },
    {
      dayName: 'Friday',
      focus: 'Chest, Shoulders & Triceps',
      isRestDay: false,
      estimatedDurationMin: duration,
      estimatedCaloriesBurned: 225,
      primaryMuscles: ['Chest', 'Shoulders', 'Arms'],
      warmUpNote: '3 min elliptical + Shoulder mobility wall angels',
      coolDownNote: 'Chest doorway stretch + Child’s pose',
      exercises: [
        { exerciseId: 'dumbbell-bench-press', sets: 3, reps: '10-12 reps', restSec: 75, completed: false },
        { exerciseId: 'shoulder-press', sets: 3, reps: '10-12 reps', restSec: 60, completed: false },
        { exerciseId: 'lateral-raises', sets: 3, reps: '12-15 reps', restSec: 45, completed: false },
        { exerciseId: 'face-pulls', sets: 3, reps: '15 reps', restSec: 45, completed: false },
        { exerciseId: 'tricep-pushdowns', sets: 3, reps: '12-15 reps', restSec: 45, completed: false },
      ],
    },
    {
      dayName: 'Saturday',
      focus: 'Full Body & Cardio',
      isRestDay: false,
      estimatedDurationMin: duration,
      estimatedCaloriesBurned: 265,
      primaryMuscles: ['Legs', 'Back', 'Chest', 'Cardio'],
      warmUpNote: '4 min brisk walk + 90/90 hips + shoulder circles',
      coolDownNote: 'Full body stretch sequence (5 min)',
      exercises: [
        { exerciseId: 'sumo-squats', sets: 3, reps: '12 reps', restSec: 60, completed: false },
        { exerciseId: 'push-ups', sets: 3, reps: '10 reps', restSec: 60, completed: false },
        { exerciseId: 'straight-arm-pulldowns', sets: 3, reps: '12 reps', restSec: 60, completed: false },
        { exerciseId: 'side-planks', sets: 2, reps: '30 sec each side', restSec: 45, completed: false },
        { exerciseId: 'cycling', sets: 1, reps: '15 min', restSec: 0, completed: false },
      ],
    },
    {
      dayName: 'Sunday',
      focus: 'Recovery & Stretching',
      isRestDay: true,
      estimatedDurationMin: 20,
      estimatedCaloriesBurned: 75,
      primaryMuscles: ['Mobility and Flexibility'],
      warmUpNote: 'Gentle 5-minute morning walk or warm shower',
      coolDownNote: 'Slow nasal breathing for 2 minutes',
      exercises: [
        { exerciseId: 'cat-cow', sets: 2, reps: '10 breath cycles', restSec: 15, completed: false },
        { exerciseId: 'hip-mobility', sets: 2, reps: '8 transitions', restSec: 30, completed: false },
        { exerciseId: 'hamstring-stretches', sets: 2, reps: '30 sec each', restSec: 15, completed: false },
        { exerciseId: 'childs-pose', sets: 1, reps: '60 sec', restSec: 0, completed: false },
      ],
    },
  ];

  // Adapt rest days based on gymDaysPerWeek so she isn't overloaded
  const restIndicesByFrequency: Record<number, number[]> = {
    2: [1, 2, 4, 5, 6],
    3: [1, 3, 5, 6],
    4: [2, 5, 6],
    5: [2, 6],
    6: [6],
  };

  const restSet = new Set(restIndicesByFrequency[daysPerWeek] || [6]);
  const adaptedDays = template7Day.map((day, i) => {
    if (restSet.has(i) && i !== 6) {
      return {
        ...day,
        focus: 'Active Recovery & Light Walk',
        isRestDay: true,
        estimatedDurationMin: 20,
        estimatedCaloriesBurned: 80,
        primaryMuscles: ['Mobility and Flexibility'],
        warmUpNote: 'Easy 15-minute outdoor or indoor walk',
        coolDownNote: 'Gentle breathing and hydration',
        exercises: [
          { exerciseId: 'cat-cow', sets: 2, reps: '8 breath cycles', restSec: 15, completed: false },
          { exerciseId: 'hip-mobility', sets: 2, reps: '8 transitions', restSec: 20, completed: false },
          { exerciseId: 'childs-pose', sets: 1, reps: '45 sec', restSec: 0, completed: false },
        ],
      };
    }
    return day;
  });

  return {
    generatedAt: new Date().toISOString(),
    splitTitle: `${daysPerWeek}-Day Balanced Strength & Recovery Split`,
    rationale: `Designed for ${profile.experience} experience with non-consecutive lower-body sessions so glutes and legs get full 48–72h recovery between intense days.`,
    days: adaptedDays,
  };
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getWeekDates(): Array<{ date: string; dayShort: string; dayNum: string; dayName: string }> {
  const today = new Date();
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const result: Array<{ date: string; dayShort: string; dayNum: string; dayName: string }> = [];

  for (let offset = -3; offset <= 3; offset++) {
    const dt = new Date(today);
    dt.setDate(today.getDate() + offset);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    result.push({
      date: `${y}-${m}-${d}`,
      dayShort: dayNames[dt.getDay()].slice(0, 1),
      dayNum: String(dt.getDate()),
      dayName: dayNames[dt.getDay()],
    });
  }
  return result;
}
