import React, { useRef, useState } from 'react';
import {
  Camera,
  Check,
  Edit3,
  Info,
  Loader2,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PAKISTANI_FOOD_DATABASE } from '../data/pakistaniFoods';
import type { FoodItem, LoggedMeal, MealSlot } from '../types/fitness';

interface Props {
  initialMode?: 'camera' | 'manual';
  onSaveMeal: (meal: LoggedMeal) => void;
  onCancel?: () => void;
}

const SLOTS: MealSlot[] = ['Breakfast', 'Morning Snack', 'Lunch', 'Evening Snack', 'Dinner'];

async function compressImageFile(file: File): Promise<{ base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (!ctx) return reject(new Error('Canvas unavailable'));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
        resolve({ base64: dataUrl, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('Could not load selected image'));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export const FoodScannerView: React.FC<Props> = ({ initialMode = 'camera', onSaveMeal, onCancel }) => {
  const [mode, setMode] = useState<'camera' | 'manual'>(initialMode);
  const [slot, setSlot] = useState<MealSlot>('Lunch');

  // Camera & AI Scan state
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [contextNote, setContextNote] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [confidenceNote, setConfidenceNote] = useState<string>('');
  const [mealTitle, setMealTitle] = useState<string>('');
  const [scannedItems, setScannedItems] = useState<FoodItem[]>([]);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);

  // Live webcam stream
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Manual food search & custom entry
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [manualCart, setManualCart] = useState<FoodItem[]>([]);
  const [customForm, setCustomForm] = useState({
    name: '',
    portionSize: '1 serving',
    calories: '',
    proteinG: '',
    carbsG: '',
    fatG: '',
    fiberG: '',
  });

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCameraOpen(false);
  };

  const startLiveCamera = async () => {
    setCameraError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 60);
    } catch {
      setCameraError('Live camera access was blocked or unavailable. You can upload a food photo instead.');
    }
  };

  const analyzeImageData = async (base64: string, mimeType: string) => {
    setIsScanning(true);
    setScanError(null);
    setPhotoPreview(base64);
    try {
      const resp = await fetch('/api/ai/scan-food', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: base64, mimeType, note: contextNote }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not analyze food photo');
      }
      setMealTitle(data.mealTitle || 'Scanned Meal');
      setConfidenceNote(data.confidenceNote || 'AI estimate based on visible plate portions.');
      const mapped: FoodItem[] = (data.items || []).map((item: Omit<FoodItem, 'id'>, idx: number) => ({
        ...item,
        id: `scan-${Date.now()}-${idx}`,
        isEstimate: true,
      }));
      setScannedItems(mapped);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Failed to scan meal');
    } finally {
      setIsScanning(false);
    }
  };

  const captureFromVideo = () => {
    const video = videoRef.current;
    if (!video) return;
    const canvas = document.createElement('canvas');
    canvas.width = Math.min(1024, video.videoWidth || 640);
    canvas.height = Math.round((canvas.width / Math.max(video.videoWidth, 1)) * (video.videoHeight || 480));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    stopCamera();
    analyzeImageData(dataUrl, 'image/jpeg');
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { base64, mimeType } = await compressImageFile(file);
      analyzeImageData(base64, mimeType);
    } catch (err) {
      setScanError(err instanceof Error ? err.message : 'Could not read image.');
    }
    e.target.value = '';
  };

  const scaleScannedItem = (id: string, factor: number) => {
    setScannedItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              portionSize: `${factor}× (${item.portionSize.replace(/^[0-9.]+×\s*\((.*)\)$/, '$1')})`,
              calories: Math.round(item.calories * factor),
              proteinG: Number((item.proteinG * factor).toFixed(1)),
              carbsG: Number((item.carbsG * factor).toFixed(1)),
              fatG: Number((item.fatG * factor).toFixed(1)),
              fiberG: Number((item.fiberG * factor).toFixed(1)),
            }
          : item
      )
    );
  };

  const updateScannedItemField = (id: string, patch: Partial<FoodItem>) => {
    setScannedItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const saveMealItems = (items: FoodItem[], source: 'camera' | 'manual', title: string) => {
    if (items.length === 0) return;
    const totalCalories = items.reduce((s, i) => s + Number(i.calories || 0), 0);
    const totalProtein = items.reduce((s, i) => s + Number(i.proteinG || 0), 0);
    const totalCarbs = items.reduce((s, i) => s + Number(i.carbsG || 0), 0);
    const totalFat = items.reduce((s, i) => s + Number(i.fatG || 0), 0);
    const totalFiber = items.reduce((s, i) => s + Number(i.fiberG || 0), 0);

    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    onSaveMeal({
      id: `meal-${Date.now()}`,
      slot,
      title: title || items.map((i) => i.name).slice(0, 2).join(' + '),
      loggedAt: nowTime,
      source,
      isEstimate: source === 'camera',
      confidenceNote: source === 'camera' ? confidenceNote : undefined,
      photoPreview: source === 'camera' ? photoPreview : undefined,
      items,
      totalCalories,
      totalProtein,
      totalCarbs,
      totalFat,
      totalFiber,
    });

    // Reset state after save
    setScannedItems([]);
    setPhotoPreview('');
    setMealTitle('');
    setManualCart([]);
  };

  const addPakistaniStaple = (foodId: string, multiplier = 1) => {
    const found = PAKISTANI_FOOD_DATABASE.find((f) => f.id === foodId);
    if (!found) return;
    const item: FoodItem = {
      id: `manual-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: found.name,
      portionSize: multiplier === 1 ? found.portionSize : `${multiplier}× ${found.portionSize}`,
      calories: Math.round(found.calories * multiplier),
      proteinG: Number((found.proteinG * multiplier).toFixed(1)),
      carbsG: Number((found.carbsG * multiplier).toFixed(1)),
      fatG: Number((found.fatG * multiplier).toFixed(1)),
      fiberG: Number((found.fiberG * multiplier).toFixed(1)),
      ingredients: found.ingredients,
    };

    if (mode === 'camera' && scannedItems.length > 0) {
      setScannedItems((prev) => [...prev, item]);
    } else {
      setManualCart((prev) => [...prev, item]);
    }
  };

  const handleAddCustomFood = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customForm.name.trim() || !customForm.calories) return;
    const item: FoodItem = {
      id: `custom-${Date.now()}`,
      name: customForm.name.trim(),
      portionSize: customForm.portionSize || '1 serving',
      calories: Math.max(0, Number(customForm.calories) || 0),
      proteinG: Math.max(0, Number(customForm.proteinG) || 0),
      carbsG: Math.max(0, Number(customForm.carbsG) || 0),
      fatG: Math.max(0, Number(customForm.fatG) || 0),
      fiberG: Math.max(0, Number(customForm.fiberG) || 0),
    };
    setManualCart((prev) => [...prev, item]);
    setCustomForm({
      name: '',
      portionSize: '1 serving',
      calories: '',
      proteinG: '',
      carbsG: '',
      fatG: '',
      fiberG: '',
    });
  };

  const categories = ['All', ...Array.from(new Set(PAKISTANI_FOOD_DATABASE.map((f) => f.category)))];
  const filteredFoods = PAKISTANI_FOOD_DATABASE.filter((f) => {
    const matchesCat = selectedCategory === 'All' || f.category === selectedCategory;
    const matchesQ =
      !searchQuery.trim() ||
      f.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      f.ingredients.some((i) => i.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCat && matchesQ;
  });

  const activeItems = mode === 'camera' ? scannedItems : manualCart;
  const totalKcal = activeItems.reduce((s, i) => s + i.calories, 0);
  const totalP = activeItems.reduce((s, i) => s + i.proteinG, 0);
  const totalC = activeItems.reduce((s, i) => s + i.carbsG, 0);
  const totalF = activeItems.reduce((s, i) => s + i.fatG, 0);
  const totalFib = activeItems.reduce((s, i) => s + i.fiberG, 0);

  return (
    <div className="space-y-6">
      {/* Header + Mode Switch */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">AI Camera Food Scanner &amp; Log</h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Identify Pakistani dishes and homemade plates, adjust portions, and save to your diary.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex p-1 rounded-xl bg-slate-200/70">
            <button
              type="button"
              onClick={() => setMode('camera')}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'camera' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              AI Photo Scan
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setMode('manual');
              }}
              className={`min-h-[40px] px-4 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                mode === 'manual' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Manual &amp; Pakistani Foods
            </button>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={() => {
                stopCamera();
                onCancel();
              }}
              aria-label="Close scanner"
              className="min-h-[44px] min-w-[44px] rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600 hover:bg-slate-50"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Meal Slot Selector */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SLOTS.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSlot(s)}
            className={`min-h-[40px] px-4 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 border transition-colors ${
              slot === s
                ? 'bg-teal-700 border-teal-700 text-white'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* CAMERA SCANNER MODE */}
      {mode === 'camera' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Capture Panel */}
          <div className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            {cameraOpen ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 aspect-[4/3]">
                  <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={captureFromVideo}
                    className="flex-1 min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Capture Plate
                  </button>
                  <button
                    type="button"
                    onClick={stopCamera}
                    className="min-h-[48px] px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                {photoPreview ? (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 aspect-[4/3] bg-slate-100">
                    <img src={photoPreview} alt="Uploaded meal preview" className="w-full h-full object-cover" />
                    {isScanning && (
                      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm flex flex-col items-center justify-center text-white p-4 text-center">
                        <Loader2 className="w-8 h-8 animate-spin mb-2" />
                        <p className="text-sm font-semibold">Identifying foods &amp; estimating portions...</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
                    <Camera className="w-10 h-10 text-teal-700 mx-auto mb-3" />
                    <h3 className="font-display font-semibold text-base text-slate-900">
                      Take or Upload a Food Photo
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 max-w-xs mx-auto leading-relaxed">
                      Works great on chapati, chicken curry, daal, biryani, paratha, raita, salad, eggs, and snacks.
                    </p>
                  </div>
                )}

                <label className="block">
                  <span className="text-xs font-semibold text-slate-700">Optional Dish Hint (helps accuracy)</span>
                  <input
                    type="text"
                    value={contextNote}
                    onChange={(e) => setContextNote(e.target.value)}
                    placeholder="e.g. 2 homemade chapatis, light oil chicken curry, dahi"
                    className="mt-1.5 w-full min-h-[44px] rounded-xl border border-slate-200 px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={startLiveCamera}
                    disabled={isScanning}
                    className="min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Camera className="w-4 h-4" />
                    Open Camera
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isScanning}
                    className="min-h-[48px] rounded-xl border border-slate-200 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 disabled:opacity-50 flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4" />
                    Upload Photo
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </>
            )}

            {cameraError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
                {cameraError}
              </p>
            )}
            {scanError && (
              <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl p-3">
                {scanError}
              </p>
            )}
          </div>

          {/* Right Nutrition Breakdown & Correction Panel */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="rounded-2xl bg-amber-50/80 border border-amber-200 p-3.5 flex items-start gap-2.5">
              <Info className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-950 leading-relaxed">
                <strong>Estimate Notice:</strong> Camera-derived calories and macros are visual estimates, not exact laboratory measurements. You can edit any food name or portion multiplier below before saving.
              </p>
            </div>

            {scannedItems.length === 0 ? (
              <div className="py-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Scan or upload a plate photo to inspect itemized calories and macros.
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Example: 2 chapatis + chicken curry + cucumber salad + yogurt
                </p>
              </div>
            ) : (
              <>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div>
                    <input
                      type="text"
                      value={mealTitle}
                      onChange={(e) => setMealTitle(e.target.value)}
                      className="font-display font-bold text-lg text-slate-900 bg-transparent border-b border-transparent focus:border-teal-700 focus:outline-none"
                    />
                    {confidenceNote && <p className="text-xs text-slate-500 mt-0.5">{confidenceNote}</p>}
                  </div>
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-xl font-bold text-teal-800">{Math.round(totalKcal)} kcal</div>
                    <div className="text-xs text-slate-600">
                      P {totalP.toFixed(0)}g · C {totalC.toFixed(0)}g · F {totalF.toFixed(0)}g · Fib {totalFib.toFixed(0)}g
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  {scannedItems.map((item) => {
                    const isEditing = editingItemId === item.id;
                    return (
                      <div key={item.id} className="rounded-2xl border border-slate-200/90 p-4 space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0 flex-1">
                            {isEditing ? (
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                <input
                                  type="text"
                                  value={item.name}
                                  onChange={(e) => updateScannedItemField(item.id, { name: e.target.value })}
                                  className="min-h-[38px] rounded-lg border border-slate-300 px-2.5 text-sm font-semibold"
                                />
                                <input
                                  type="text"
                                  value={item.portionSize}
                                  onChange={(e) => updateScannedItemField(item.id, { portionSize: e.target.value })}
                                  className="min-h-[38px] rounded-lg border border-slate-300 px-2.5 text-xs"
                                />
                              </div>
                            ) : (
                              <>
                                <h4 className="font-semibold text-sm text-slate-900">{item.name}</h4>
                                <p className="text-xs text-slate-500 mt-0.5">{item.portionSize}</p>
                              </>
                            )}
                            {item.ingredients && item.ingredients.length > 0 && (
                              <p className="text-xs text-slate-500 mt-1">
                                Ingredients: {item.ingredients.join(', ')}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => setEditingItemId(isEditing ? null : item.id)}
                              aria-label="Edit food item"
                              className="min-h-[40px] min-w-[40px] rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center"
                            >
                              {isEditing ? <Check className="w-4 h-4 text-teal-700" /> : <Edit3 className="w-4 h-4" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => setScannedItems((prev) => prev.filter((x) => x.id !== item.id))}
                              aria-label="Remove item"
                              className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {isEditing ? (
                          <div className="grid grid-cols-5 gap-2 pt-1">
                            {(
                              [
                                ['calories', 'kcal'],
                                ['proteinG', 'Pro (g)'],
                                ['carbsG', 'Carb (g)'],
                                ['fatG', 'Fat (g)'],
                                ['fiberG', 'Fib (g)'],
                              ] as const
                            ).map(([field, lbl]) => (
                              <label key={field} className="block">
                                <span className="text-[10px] text-slate-500">{lbl}</span>
                                <input
                                  type="number"
                                  value={item[field]}
                                  onChange={(e) =>
                                    updateScannedItemField(item.id, { [field]: Math.max(0, Number(e.target.value) || 0) })
                                  }
                                  className="w-full min-h-[36px] rounded-lg border border-slate-300 px-2 text-xs font-mono tabular-nums"
                                />
                              </label>
                            ))}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="text-xs font-mono tabular-nums text-slate-700">
                              <strong className="text-slate-900">{item.calories} kcal</strong> · P {item.proteinG}g · C{' '}
                              {item.carbsG}g · F {item.fatG}g · Fib {item.fiberG}g
                            </div>
                            <div className="flex items-center gap-1">
                              {[0.5, 1.5, 2].map((mult) => (
                                <button
                                  key={mult}
                                  type="button"
                                  onClick={() => scaleScannedItem(item.id, mult)}
                                  className="min-h-[32px] px-2.5 rounded-lg border border-slate-200 text-[11px] font-mono font-semibold text-slate-700 hover:bg-slate-100"
                                >
                                  {mult}×
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick append Pakistani staple if scanner missed something */}
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <span className="text-xs text-slate-500">Missed an item? Add quickly:</span>
                  {['chapati-wheat', 'plain-yogurt-dahi', 'cucumber-kachumber', 'boiled-egg'].map((fid) => {
                    const food = PAKISTANI_FOOD_DATABASE.find((f) => f.id === fid);
                    if (!food) return null;
                    return (
                      <button
                        key={fid}
                        type="button"
                        onClick={() => addPakistaniStaple(fid, 1)}
                        className="min-h-[36px] px-3 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
                      >
                        + {food.name.split('(')[0].trim()}
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={() => saveMealItems(scannedItems, 'camera', mealTitle)}
                  className="w-full min-h-[48px] rounded-2xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
                >
                  Save Meal to {slot} ({Math.round(totalKcal)} kcal)
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* MANUAL & PAKISTANI FOOD ENTRY MODE */}
      {mode === 'manual' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Food Database */}
          <div className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chapati, paratha, daal, karahi, biryani, nihari, eggs..."
                className="w-full min-h-[44px] rounded-xl border border-slate-200 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-teal-700"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="divide-y divide-slate-100 max-h-[480px] overflow-y-auto pr-1">
              {filteredFoods.map((food) => (
                <div key={food.id} className="py-3.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-sm text-slate-900">{food.name}</h4>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {food.portionSize} · <span className="font-mono tabular-nums">{food.calories} kcal</span> · P{' '}
                      {food.proteinG}g · C {food.carbsG}g · F {food.fatG}g
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => addPakistaniStaple(food.id, 1)}
                      className="min-h-[40px] px-3 rounded-xl bg-teal-50 text-teal-900 text-xs font-semibold hover:bg-teal-100 flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add 1×
                    </button>
                    <button
                      type="button"
                      onClick={() => addPakistaniStaple(food.id, 2)}
                      className="min-h-[40px] px-2.5 rounded-xl border border-slate-200 text-xs font-mono font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      2×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right Selected Tray + Custom Manual Entry */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-base text-slate-900">Selected for {slot}</h3>
                <span className="font-mono tabular-nums text-sm font-bold text-teal-800">
                  {Math.round(totalKcal)} kcal
                </span>
              </div>

              {manualCart.length === 0 ? (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Tap foods on the left or enter a custom item below.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {manualCart.map((item) => (
                    <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-slate-900 truncate">{item.name}</div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {item.portionSize} · {item.calories} kcal · P {item.proteinG}g
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setManualCart((prev) => prev.filter((x) => x.id !== item.id))}
                        aria-label="Remove item"
                        className="min-h-[40px] min-w-[40px] rounded-lg text-slate-400 hover:text-rose-600 flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {manualCart.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    saveMealItems(
                      manualCart,
                      'manual',
                      manualCart.map((m) => m.name.split('(')[0].trim()).slice(0, 2).join(' & ')
                    )
                  }
                  className="w-full min-h-[48px] rounded-xl bg-teal-700 text-white text-sm font-semibold hover:bg-teal-800 transition-colors"
                >
                  Save to {slot}
                </button>
              )}
            </div>

            {/* Custom Food Entry Form */}
            <form onSubmit={handleAddCustomFood} className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="font-display font-bold text-sm text-slate-900">Custom Food Entry</h3>
              <input
                type="text"
                required
                placeholder="Food name (e.g. Homemade Seekh Kabab)"
                value={customForm.name}
                onChange={(e) => setCustomForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  type="text"
                  placeholder="Portion (e.g. 2 pieces)"
                  value={customForm.portionSize}
                  onChange={(e) => setCustomForm((p) => ({ ...p, portionSize: e.target.value }))}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Calories (kcal)"
                  value={customForm.calories}
                  onChange={(e) => setCustomForm((p) => ({ ...p, calories: e.target.value }))}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-mono tabular-nums"
                />
              </div>
              <div className="grid grid-cols-4 gap-2">
                <input
                  type="number"
                  placeholder="Pro (g)"
                  value={customForm.proteinG}
                  onChange={(e) => setCustomForm((p) => ({ ...p, proteinG: e.target.value }))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs font-mono tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Carb (g)"
                  value={customForm.carbsG}
                  onChange={(e) => setCustomForm((p) => ({ ...p, carbsG: e.target.value }))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs font-mono tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Fat (g)"
                  value={customForm.fatG}
                  onChange={(e) => setCustomForm((p) => ({ ...p, fatG: e.target.value }))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs font-mono tabular-nums"
                />
                <input
                  type="number"
                  placeholder="Fib (g)"
                  value={customForm.fiberG}
                  onChange={(e) => setCustomForm((p) => ({ ...p, fiberG: e.target.value }))}
                  className="min-h-[40px] rounded-xl border border-slate-200 px-2.5 text-xs font-mono tabular-nums"
                />
              </div>
              <button
                type="submit"
                className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 text-slate-800 text-xs font-semibold hover:bg-slate-100"
              >
                Add Custom Item
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
