import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI, Type, ThinkingLevel } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL = 'gemini-4-hydrogen';

function getAI() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeParseJson<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    const cleaned = raw.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return fallback;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '15mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, model: MODEL });
  });

  // 1. AI Camera Food Scanner
  app.post('/api/ai/scan-food', async (req, res) => {
    try {
      const { imageBase64, mimeType, note } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        note?: string;
      };

      if (!imageBase64) {
        return res.status(400).json({ error: 'Food image data is required.' });
      }

      const ai = getAI();
      const base64Clean = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;

      const prompt = [
        'Analyze this food photograph carefully as a clinical nutritionist specializing in Pakistani, South Asian, and everyday international home-cooked meals.',
        'Identify every visible food item on the plate or bowl (for example: chapati, roti, paratha, chicken karahi, chicken tikka, daal, biryani, basmati rice, nihari, haleem, sabzi, boiled or fried eggs, milk, dahi/yogurt, cucumber salad, fruits, nuts).',
        'Estimate realistic household portion sizes (e.g. "2 medium whole wheat chapatis (~90g)", "1 cup chicken curry (~200g)", "1 small bowl cucumber salad (~100g)").',
        'Calculate estimated calories, protein (g), carbohydrates (g), fat (g), and dietary fiber (g) for each item, plus likely ingredients.',
        'Always note clearly that visual food recognition produces an estimate rather than an exact measurement.',
        note ? `Additional user context: ${note}` : '',
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: {
          parts: [
            {
              inlineData: {
                mimeType: mimeType || 'image/jpeg',
                data: base64Clean,
              },
            },
            { text: prompt },
          ],
        },
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              mealTitle: { type: Type.STRING, description: 'Short descriptive name for the meal' },
              confidenceNote: { type: Type.STRING, description: 'Brief note on visibility or estimation assumptions' },
              items: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    portionSize: { type: Type.STRING },
                    calories: { type: Type.NUMBER },
                    proteinG: { type: Type.NUMBER },
                    carbsG: { type: Type.NUMBER },
                    fatG: { type: Type.NUMBER },
                    fiberG: { type: Type.NUMBER },
                    ingredients: {
                      type: Type.ARRAY,
                      items: { type: Type.STRING },
                    },
                  },
                  required: ['name', 'portionSize', 'calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'ingredients'],
                },
              },
            },
            required: ['mealTitle', 'confidenceNote', 'items'],
          },
        },
      });

      const parsed = safeParseJson(response.text, {
        mealTitle: 'Scanned Meal',
        confidenceNote: 'Visual estimate based on standard serving sizes.',
        items: [],
      });

      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to analyze food photo.';
      res.status(500).json({ error: message });
    }
  });

  // 2. Personalized Weekly Diet Planner
  app.post('/api/ai/generate-diet-plan', async (req, res) => {
    try {
      const { profile, targets } = req.body;
      if (!profile || !targets) {
        return res.status(400).json({ error: 'Profile and nutrition targets are required.' });
      }

      const ai = getAI();
      const prompt = `Create a practical, nourishing 7-day daily meal plan (Monday through Sunday) for a woman with the following profile:
- Age: ${profile.age}, Height: ${profile.heightCm} cm, Current weight: ${profile.currentWeightKg} kg, Target weight: ${profile.targetWeightKg} kg
- Main goal: ${profile.mainGoal}
- Daily calorie target: ${targets.calorieTarget} kcal (Protein: ${targets.proteinG}g, Carbs: ${targets.carbsG}g, Fat: ${targets.fatG}g)
- Dietary preference: ${profile.dietaryPreference}
- Food allergies / intolerances: ${profile.allergies || 'None'}
- Medical or physical limitations: ${profile.medicalLimitations || 'None'}
- Preferred meal timings: ${profile.mealTimings || 'Standard daytime schedule'}

Requirements:
1. Divide each day into exactly 5 slots: "Breakfast", "Morning Snack", "Lunch", "Evening Snack", "Dinner".
2. Prioritize authentic Pakistani home-cooked meals (such as whole-wheat roti/chapati, daal, chicken karahi, grilled chicken tikka, sabzi, omelette, dahi/raita, oats, fruit chaat, chana chaat, fish/paneer) combined with affordable everyday supermarket ingredients.
3. Keep daily calories within ~8% of ${targets.calorieTarget} kcal and respect ${profile.dietaryPreference} and allergies (${profile.allergies || 'none'}).
4. For every meal include: foodName, portionSize, calories, proteinG, carbsG, fatG, fiberG, ingredients (array), cookingInstructions (concise 2-3 step string), and alternatives (array of 2 similar-calorie swaps).`;

      const mealSchema = {
        type: Type.OBJECT,
        properties: {
          slot: { type: Type.STRING },
          foodName: { type: Type.STRING },
          portionSize: { type: Type.STRING },
          calories: { type: Type.NUMBER },
          proteinG: { type: Type.NUMBER },
          carbsG: { type: Type.NUMBER },
          fatG: { type: Type.NUMBER },
          fiberG: { type: Type.NUMBER },
          ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
          cookingInstructions: { type: Type.STRING },
          alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['slot', 'foodName', 'portionSize', 'calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'ingredients', 'cookingInstructions', 'alternatives'],
      };

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              weeklyTheme: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayName: { type: Type.STRING },
                    meals: {
                      type: Type.ARRAY,
                      items: mealSchema,
                    },
                  },
                  required: ['dayName', 'meals'],
                },
              },
            },
            required: ['weeklyTheme', 'days'],
          },
        },
      });

      const parsed = safeParseJson(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Could not parse generated diet plan.' });
      }
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate diet plan.';
      res.status(500).json({ error: message });
    }
  });

  // 3. Replace a Single Meal Within Daily Targets
  app.post('/api/ai/replace-meal', async (req, res) => {
    try {
      const { profile, targets, slot, currentMeal, preferenceNote } = req.body;
      const ai = getAI();

      const prompt = `Suggest a replacement meal for "${slot}" to replace "${currentMeal?.foodName}" (${currentMeal?.calories} kcal).
Target slot budget: ~${currentMeal?.calories || Math.round(targets.calorieTarget * 0.25)} kcal, ~${currentMeal?.proteinG || 20}g protein.
Dietary preference: ${profile.dietaryPreference}. Allergies: ${profile.allergies || 'None'}.
User preference for this swap: ${preferenceNote || 'Something fresh, Pakistani home-cooked or simple supermarket ingredients'}.`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              slot: { type: Type.STRING },
              foodName: { type: Type.STRING },
              portionSize: { type: Type.STRING },
              calories: { type: Type.NUMBER },
              proteinG: { type: Type.NUMBER },
              carbsG: { type: Type.NUMBER },
              fatG: { type: Type.NUMBER },
              fiberG: { type: Type.NUMBER },
              ingredients: { type: Type.ARRAY, items: { type: Type.STRING } },
              cookingInstructions: { type: Type.STRING },
              alternatives: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['slot', 'foodName', 'portionSize', 'calories', 'proteinG', 'carbsG', 'fatG', 'fiberG', 'ingredients', 'cookingInstructions', 'alternatives'],
          },
        },
      });

      const parsed = safeParseJson(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Could not parse replacement meal.' });
      }
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to replace meal.';
      res.status(500).json({ error: message });
    }
  });

  // 4. Personalized Weekly Gym Schedule
  app.post('/api/ai/generate-workout-plan', async (req, res) => {
    try {
      const { profile, availableExercises } = req.body;
      const ai = getAI();

      const exerciseListText = (availableExercises as Array<{ id: string; name: string; category: string }>)
        .map((e) => `${e.id}: ${e.name} (${e.category})`)
        .join('\n');

      const prompt = `Build a personalized 7-day gym & recovery schedule (Monday through Sunday) for a woman with this profile:
- Fitness experience: ${profile.experience}
- Main goal: ${profile.mainGoal}
- Gym availability: ${profile.gymDaysPerWeek} training days per week (remaining days should be active recovery / mobility / rest)
- Workout duration per session: ${profile.workoutDurationMin} minutes
- Medical or physical limitations: ${profile.medicalLimitations || 'None'}

CRITICAL TRAINING RULES:
1. Never schedule intense training of the same primary muscle group on consecutive days without adequate recovery (e.g., avoid Legs/Glutes back-to-back).
2. Choose exercises strictly using the exact IDs from the provided library below.
3. Each training day should include 4-6 exercises appropriate for her experience level and ${profile.workoutDurationMin}-minute session duration, plus warmUp and coolDown notes.

Available Exercise Library (id: name (category)):
${exerciseListText}`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              splitTitle: { type: Type.STRING },
              rationale: { type: Type.STRING },
              days: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    dayName: { type: Type.STRING },
                    focus: { type: Type.STRING },
                    isRestDay: { type: Type.BOOLEAN },
                    estimatedDurationMin: { type: Type.NUMBER },
                    estimatedCaloriesBurned: { type: Type.NUMBER },
                    primaryMuscles: { type: Type.ARRAY, items: { type: Type.STRING } },
                    warmUpNote: { type: Type.STRING },
                    coolDownNote: { type: Type.STRING },
                    exercises: {
                      type: Type.ARRAY,
                      items: {
                        type: Type.OBJECT,
                        properties: {
                          exerciseId: { type: Type.STRING },
                          sets: { type: Type.NUMBER },
                          reps: { type: Type.STRING },
                          restSec: { type: Type.NUMBER },
                        },
                        required: ['exerciseId', 'sets', 'reps', 'restSec'],
                      },
                    },
                  },
                  required: ['dayName', 'focus', 'isRestDay', 'estimatedDurationMin', 'estimatedCaloriesBurned', 'primaryMuscles', 'warmUpNote', 'coolDownNote', 'exercises'],
                },
              },
            },
            required: ['splitTitle', 'rationale', 'days'],
          },
        },
      });

      const parsed = safeParseJson(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Could not parse workout schedule.' });
      }
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate workout plan.';
      res.status(500).json({ error: message });
    }
  });

  // 5. Weekly Progress Report & Recommendations
  app.post('/api/ai/weekly-report', async (req, res) => {
    try {
      const { profile, targets, weeklyStats } = req.body;
      const ai = getAI();

      const prompt = `Generate a warm, encouraging, data-driven weekly fitness & nutrition check-in report for ${profile.name || 'her'}.
Profile: Age ${profile.age}, Current Weight ${weeklyStats.latestWeightKg} kg, Target Weight ${profile.targetWeightKg} kg, Goal: ${profile.mainGoal}.
Daily Targets: ${targets.calorieTarget} kcal, ${targets.proteinG}g protein.
This Week's Performance:
- Weekly average calories: ${weeklyStats.avgCalories} kcal
- Weekly average protein: ${weeklyStats.avgProtein} g
- Workout completion rate: ${weeklyStats.workoutCompletionPct}%
- Weight change recorded: ${weeklyStats.weightDeltaKg} kg
- Waist / Hip latest: ${weeklyStats.waistCm || 'Not logged'} cm / ${weeklyStats.hipCm || 'Not logged'} cm

Return structured JSON with: headline, summary (2-3 crisp sentences), highlights (3 short bullet strings), adjustments (3 actionable next-week tips tailored to Pakistani home nutrition and strength consistency).`;

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: { type: Type.STRING },
              summary: { type: Type.STRING },
              highlights: { type: Type.ARRAY, items: { type: Type.STRING } },
              adjustments: { type: Type.ARRAY, items: { type: Type.STRING } },
            },
            required: ['headline', 'summary', 'highlights', 'adjustments'],
          },
        },
      });

      const parsed = safeParseJson(response.text, null);
      if (!parsed) {
        return res.status(502).json({ error: 'Could not generate weekly report.' });
      }
      res.json(parsed);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to generate weekly report.';
      res.status(500).json({ error: message });
    }
  });

  // 6. Smart AI Coach Chat (text + optional food photo)
  app.post('/api/ai/coach', async (req, res) => {
    try {
      const { profile, targets, todaySummary, todayWorkout, question, history, imageBase64, mimeType } = req.body;
      if (!question && !imageBase64) {
        return res.status(400).json({ error: 'Please ask a question or attach a photo.' });
      }

      const ai = getAI();
      const systemInstruction = `You are HerFit AI, a supportive, knowledgeable personal nutritionist and women's strength coach.
Always give practical, realistic advice tailored to Pakistani home cooking (roti, chapati, daal, chicken karahi, tikka, raita, sabzi) as well as everyday groceries.
Keep answers concise, scannable, warm, and medically responsible (remind that nutrition camera checks are estimates and consult a doctor for medical issues).

Current User Context:
- Name: ${profile?.name || 'User'}, Age: ${profile?.age}, Height: ${profile?.heightCm}cm, Weight: ${profile?.currentWeightKg}kg -> Goal: ${profile?.targetWeightKg}kg
- Goal: ${profile?.mainGoal}, Experience: ${profile?.experience}, Diet: ${profile?.dietaryPreference}
- Allergies: ${profile?.allergies || 'None'}, Limitations: ${profile?.medicalLimitations || 'None'}
- Daily Targets: ${targets?.calorieTarget} kcal | Protein ${targets?.proteinG}g | Carbs ${targets?.carbsG}g | Fat ${targets?.fatG}g
- Today's Intake So Far: ${todaySummary?.calories || 0} kcal | Protein ${todaySummary?.protein || 0}g | Carbs ${todaySummary?.carbs || 0}g | Fat ${todaySummary?.fat || 0}g | Water ${todaySummary?.waterMl || 0}ml | Steps ${todaySummary?.steps || 0}
- Today's Planned Workout: ${todayWorkout?.focus || 'Rest & Mobility'} (${todayWorkout?.exercisesCount || 0} exercises)`;

      const historyText = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role: string; text: string }) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
            .join('\n')
        : '';

      const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imageBase64) {
        const base64Clean = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        parts.push({
          inlineData: {
            mimeType: mimeType || 'image/jpeg',
            data: base64Clean,
          },
        });
      }
      parts.push({
        text: `${historyText ? `Recent conversation:\n${historyText}\n\n` : ''}User question: ${question || 'How many calories and macros are in this meal?'}`,
      });

      const response = await ai.models.generateContent({
        model: MODEL,
        contents: { parts },
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      res.json({ reply: response.text || 'I could not generate a response right now. Please try again.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Coach request failed.';
      res.status(500).json({ error: message });
    }
  });

  // Vite dev middleware or static production build
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HerFit AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
