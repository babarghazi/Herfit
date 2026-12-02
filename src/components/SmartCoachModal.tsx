import React, { useRef, useState } from 'react';
import { Camera, Loader2, Send, X } from 'lucide-react';
import type {
  CalculatedTargets,
  CoachMessage,
  DailyLog,
  UserProfile,
  WorkoutDay,
} from '../types/fitness';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  profile: UserProfile;
  targets: CalculatedTargets;
  todayLog: DailyLog;
  todayWorkout?: WorkoutDay;
  messages: CoachMessage[];
  onUpdateMessages: (messages: CoachMessage[]) => void;
}

const COACH_EMBLEM = '/src/assets/images/coach_botanical_emblem_1794645567079.jpg';

const QUICK_PROMPTS = [
  'What should I eat today?',
  'What workout should I do today?',
  'Which exercises target glutes?',
  'How much protein do I need?',
  'What can I eat instead of rice?',
  'Suggest low-carb alternatives to common snacks',
];

export const SmartCoachModal: React.FC<Props> = ({
  isOpen,
  onClose,
  profile,
  targets,
  todayLog,
  todayWorkout,
  messages,
  onUpdateMessages,
}) => {
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const todaySummary = {
    calories: Math.round(todayLog.meals.reduce((s, m) => s + m.totalCalories, 0)),
    protein: Math.round(todayLog.meals.reduce((s, m) => s + m.totalProtein, 0)),
    carbs: Math.round(todayLog.meals.reduce((s, m) => s + m.totalCarbs, 0)),
    fat: Math.round(todayLog.meals.reduce((s, m) => s + m.totalFat, 0)),
    waterMl: todayLog.waterMl,
    steps: todayLog.steps,
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        setAttachedImage(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const sendMessage = async (textOverride?: string) => {
    const questionText = (textOverride ?? input).trim();
    if (!questionText && !attachedImage) return;

    const userMsg: CoachMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: questionText || 'How many calories are in this meal?',
      imagePreview: attachedImage || undefined,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const nextMessages = [...messages, userMsg];
    onUpdateMessages(nextMessages);
    setInput('');
    const imgToSend = attachedImage;
    setAttachedImage('');
    setIsSending(true);

    try {
      const resp = await fetch('/api/ai/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          targets,
          todaySummary,
          todayWorkout: {
            focus: todayWorkout?.focus || 'Recovery & Mobility',
            exercisesCount: todayWorkout?.exercises.length || 0,
          },
          question: userMsg.text,
          history: nextMessages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
          imageBase64: imgToSend || undefined,
          mimeType: imgToSend ? 'image/jpeg' : undefined,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Coach unavailable');

      const assistantMsg: CoachMessage = {
        id: `msg-${Date.now()}-ai`,
        role: 'assistant',
        text: data.reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onUpdateMessages([...nextMessages, assistantMsg]);
    } catch (err) {
      const errMsg: CoachMessage = {
        id: `msg-${Date.now()}-err`,
        role: 'assistant',
        text: err instanceof Error ? `Unable to reach coach: ${err.message}` : 'Unable to respond right now.',
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      onUpdateMessages([...nextMessages, errMsg]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 backdrop-blur-sm">
      <div className="w-full max-w-lg bg-white h-full flex flex-col shadow-2xl">
        {/* Coach Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src={COACH_EMBLEM}
              alt="HerFit AI Coach emblem"
              className="w-10 h-10 rounded-xl object-cover border border-slate-200"
            />
            <div>
              <h2 className="font-display font-bold text-base text-slate-900">Smart AI Coach</h2>
              <p className="text-xs text-slate-500">
                Remaining today: {Math.max(0, targets.calorieTarget - todaySummary.calories)} kcal · P{' '}
                {Math.max(0, targets.proteinG - todaySummary.protein)}g left
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close coach"
            className="min-h-[44px] min-w-[44px] rounded-xl text-slate-500 hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Messages Feed */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-[#F8F9FA]">
          {messages.length === 0 && (
            <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
              <p className="text-sm text-slate-800 leading-relaxed">
                Ask me anything about your Pakistani home meals, calorie swaps, protein goals, or today’s gym routine.
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => sendMessage(q)}
                    className="text-left min-h-[38px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-teal-50 hover:border-teal-700/30 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-teal-700 text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                {msg.imagePreview && (
                  <img
                    src={msg.imagePreview}
                    alt="Meal attachment"
                    className="w-44 h-32 object-cover rounded-xl mb-2"
                  />
                )}
                {msg.text}
              </div>
              <span className="text-[10px] text-slate-400 mt-1 px-1">{msg.timestamp}</span>
            </div>
          ))}

          {isSending && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-teal-700" />
              <span>Coach is thinking...</span>
            </div>
          )}
        </div>

        {/* Quick prompts bar when chat already active */}
        {messages.length > 0 && (
          <div className="px-4 py-2 border-t border-slate-100 bg-white flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {QUICK_PROMPTS.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => sendMessage(q)}
                className="min-h-[34px] px-3 rounded-lg border border-slate-200 bg-slate-50 text-[11px] font-medium text-slate-700 whitespace-nowrap shrink-0 hover:bg-teal-50"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-4 border-t border-slate-200 bg-white space-y-2.5 pb-safe"
        >
          {attachedImage && (
            <div className="relative inline-block">
              <img
                src={attachedImage}
                alt="Attached food"
                className="w-16 h-16 rounded-xl object-cover border border-slate-200"
              />
              <button
                type="button"
                onClick={() => setAttachedImage('')}
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              aria-label="Attach meal photo"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center shrink-0"
            >
              <Camera className="w-4 h-4" />
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleImagePick}
              className="hidden"
            />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about food swaps, protein, or workouts..."
              className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
            />
            <button
              type="submit"
              disabled={isSending || (!input.trim() && !attachedImage)}
              aria-label="Send question"
              className="min-h-[44px] min-w-[44px] rounded-xl bg-teal-700 text-white hover:bg-teal-800 disabled:opacity-40 flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
