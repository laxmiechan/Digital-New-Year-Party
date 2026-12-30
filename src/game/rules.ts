import {
  BbqDishId,
  BbqDishSpec,
  BbqItemState,
  BbqPhase,
  BbqRunState,
  FireworkSpec,
  FireworkType,
  FlipGrade,
  PovMode,
  ShellPattern,
  StorageData,
} from './types';

export const FIREWORK_SPECS: Record<FireworkType, FireworkSpec> = {
  sparkler: {
    id: 'sparkler',
    label: 'Kembang Api',
    shortHint: 'Tahan & goyang tangan',
    basePoints: 18,
    finaleCharge: 2.5,
    cooldown: 0.08,
    accent: '#f5b841',
  },
  petasan: {
    id: 'petasan',
    label: 'Petasan',
    shortHint: 'Lempar ke halaman',
    basePoints: 85,
    finaleCharge: 8,
    cooldown: 0.35,
    accent: '#f05a3e',
  },
  skyrocket: {
    id: 'skyrocket',
    label: 'Kembang Api Besar',
    shortHint: 'Luncurkan ke langit',
    basePoints: 140,
    finaleCharge: 12,
    cooldown: 0.42,
    accent: '#4cc9f0',
  },
};

export const FIREWORK_ORDER: FireworkType[] = ['sparkler', 'petasan', 'skyrocket'];

export const POV_LABELS: Record<PovMode, { fireworks: string; bbq: string }> = {
  hand: { fireworks: 'POV Tangan', bbq: 'POV Tangan' },
  courtyard: { fireworks: 'POV Halaman', bbq: 'POV Dekat' },
  sky: { fireworks: 'POV Langit', bbq: 'POV Samping' },
};

export const POV_ORDER: PovMode[] = ['hand', 'courtyard', 'sky'];

export const SHELL_PATTERNS: ShellPattern[] = [
  'peony',
  'willow',
  'chrysanthemum',
  'ring',
  'double',
  'heart',
];

export const SHELL_PALETTES: number[][] = [
  [0xffd166, 0xff9f1c, 0xfff3b0], // Gold Willow
  [0xff4d6d, 0xff8fa3, 0xffe5ec], // Crimson Blossom
  [0x38bdf8, 0x7dd3fc, 0xe0f2fe], // Sapphire Burst
  [0x34d399, 0xa7f3d0, 0xfef08a], // Emerald & Gold
  [0xc084fc, 0xf472b6, 0xfff1f2], // Orchid Rose
  [0xfb7185, 0xfbbf24, 0x38bdf8], // Rainbow Festival
];

export const BBQ_DISHES: Record<BbqDishId, BbqDishSpec> = {
  sate: {
    id: 'sate',
    label: 'Sate Ayam',
    subtitle: '5 tusuk sate bumbu kacang',
    sauceLabel: 'Bumbu Kacang',
    itemCount: 5,
    cookSpeed: 13.5,
    targetHeat: [60, 88],
    perfectWindow: [68, 90],
    burnThreshold: 98,
    basePoints: 220,
    accent: '#f59e0b',
  },
  barbekue: {
    id: 'barbekue',
    label: 'Barbekue',
    subtitle: 'Steak iga & sosis panggang',
    sauceLabel: 'Saus BBQ Madu',
    itemCount: 4,
    cookSpeed: 11.2,
    targetHeat: [65, 92],
    perfectWindow: [66, 88],
    burnThreshold: 97,
    basePoints: 280,
    accent: '#ef4444',
  },
  ikan: {
    id: 'ikan',
    label: 'Ikan Bakar',
    subtitle: '2 ikan gurame kecap pedas',
    sauceLabel: 'Kecap Sambal',
    itemCount: 2,
    cookSpeed: 9.8,
    targetHeat: [55, 84],
    perfectWindow: [70, 91],
    burnThreshold: 98,
    basePoints: 340,
    accent: '#22c55e',
  },
  jagung: {
    id: 'jagung',
    label: 'Jagung Bakar',
    subtitle: '3 jagung manis mentega pedas',
    sauceLabel: 'Mentega Pedas',
    itemCount: 3,
    cookSpeed: 12.2,
    targetHeat: [52, 85],
    perfectWindow: [65, 90],
    burnThreshold: 98,
    basePoints: 200,
    accent: '#eab308',
  },
};

export const BBQ_DISH_ORDER: BbqDishId[] = ['sate', 'barbekue', 'ikan', 'jagung'];

export const COMBO_WINDOW_SEC = 4.5;
export const MAX_COMBO = 12;
export const INITIAL_COUNTDOWN_SECONDS = 60;

export function calculateComboMultiplier(combo: number): number {
  const clamped = Math.max(1, Math.min(MAX_COMBO, Math.floor(combo)));
  return 1 + (clamped - 1) * 0.25;
}

export function calculateFireworkScore(type: FireworkType, combo: number, isFinale = false): number {
  const base = FIREWORK_SPECS[type].basePoints;
  const mult = calculateComboMultiplier(combo);
  const finaleBonus = isFinale ? 1.5 : 1;
  return Math.round(base * mult * finaleBonus);
}

export function advanceFinaleCharge(current: number, deltaCharge: number): number {
  return Math.max(0, Math.min(100, current + deltaCharge));
}

export function formatCountdown(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function createInitialBbqState(dishId: BbqDishId): BbqRunState {
  const spec = BBQ_DISHES[dishId];
  const items: BbqItemState[] = Array.from({ length: spec.itemCount }, (_, index) => ({
    index,
    sideA: 0,
    sideB: 0,
    basteA: 0,
    basteB: 0,
    flipped: false,
    done: false,
    grade: null,
  }));
  return {
    dishId,
    phase: 'fan',
    tool: 'kipas',
    heat: 28,
    fanProgress: 0,
    basteProgress: 0,
    items,
    activeTime: 0,
    score: 0,
    combo: 0,
    perfectCount: 0,
    burnedCount: 0,
    promptText: 'Kipas arang sampai bara merah membara!',
    lastCallout: null,
    lastCalloutAt: 0,
  };
}

export function applyFanAction(state: BbqRunState, power = 1): BbqRunState {
  const nextHeat = Math.min(100, state.heat + 12 * power);
  let nextPhase: BbqPhase = state.phase;
  let nextTool = state.tool;
  let fanProgress = state.fanProgress;
  let promptText = state.promptText;
  let score = state.score;
  let lastCallout = state.lastCallout;

  if (state.phase === 'fan') {
    fanProgress = Math.min(100, fanProgress + 22 * power);
    score += Math.round(15 * power);
    if (fanProgress >= 100 && nextHeat >= 58) {
      nextPhase = 'baste';
      nextTool = 'kuas';
      const sauce = BBQ_DISHES[state.dishId].sauceLabel;
      promptText = `Oles ${sauce} ke seluruh permukaan!`;
      lastCallout = 'Bara Mantap!';
    }
  } else {
    lastCallout = nextHeat > 92 ? 'Panas Banget!' : 'Bara Nyala!';
  }

  return {
    ...state,
    heat: nextHeat,
    phase: nextPhase,
    tool: nextTool,
    fanProgress,
    score,
    promptText,
    lastCallout,
    lastCalloutAt: Date.now(),
  };
}

export function applyBasteAction(
  state: BbqRunState,
  itemIndex: number | null,
  amount = 34,
): BbqRunState {
  const spec = BBQ_DISHES[state.dishId];
  const items = state.items.map((item) => {
    if (itemIndex !== null && item.index !== itemIndex) return item;
    if (item.done) return item;
    if (!item.flipped) {
      return { ...item, basteA: Math.min(100, item.basteA + amount) };
    }
    return { ...item, basteB: Math.min(100, item.basteB + amount) };
  });

  const avgBaste =
    items.reduce((sum, item) => sum + (item.flipped ? item.basteB : item.basteA), 0) /
    items.length;

  let nextPhase: BbqPhase = state.phase;
  let nextTool = state.tool;
  let promptText = state.promptText;
  let score = state.score;
  let lastCallout = state.lastCallout;

  if (state.phase === 'baste') {
    score += 20;
    if (avgBaste >= 85) {
      nextPhase = 'grill';
      nextTool = 'capit';
      promptText = 'Bakar merata! Balik tepat saat warna emas!';
      lastCallout = 'Bumbu Meresap!';
    }
  } else if (state.phase === 'grill') {
    score += 12;
    lastCallout = `+${spec.sauceLabel}`;
  }

  return {
    ...state,
    items,
    basteProgress: Math.min(100, Math.round(avgBaste)),
    phase: nextPhase,
    tool: nextTool,
    score,
    promptText,
    lastCallout,
    lastCalloutAt: Date.now(),
  };
}

export function evaluateCookProgress(progress: number, dishId: BbqDishId): FlipGrade {
  const [minPerfect, maxPerfect] = BBQ_DISHES[dishId].perfectWindow;
  if (progress >= BBQ_DISHES[dishId].burnThreshold) return 'gosong';
  if (progress >= minPerfect && progress <= maxPerfect) return 'sempurna';
  if (progress >= minPerfect - 18 && progress < BBQ_DISHES[dishId].burnThreshold) return 'mantap';
  return 'kurang';
}

export function applyFlipAction(state: BbqRunState, itemIndex: number): BbqRunState {
  const spec = BBQ_DISHES[state.dishId];
  const target = state.items[itemIndex];
  if (!target || target.done) return state;

  const progress = target.flipped ? target.sideB : target.sideA;
  const grade = evaluateCookProgress(progress, state.dishId);

  let deltaPoints = 0;
  let combo = state.combo;
  let perfectCount = state.perfectCount;
  let burnedCount = state.burnedCount;
  let callout = '';

  if (grade === 'sempurna') {
    combo += 1;
    perfectCount += 1;
    deltaPoints = Math.round(spec.basePoints * (1 + Math.min(combo, 6) * 0.12));
    callout = target.flipped ? 'Matang Sempurna!' : 'Balik Sempurna!';
  } else if (grade === 'mantap') {
    combo += 1;
    deltaPoints = Math.round(spec.basePoints * 0.72);
    callout = target.flipped ? 'Mantap!' : 'Bagus!';
  } else if (grade === 'kurang') {
    combo = 0;
    deltaPoints = Math.round(spec.basePoints * 0.25);
    callout = 'Masih Mentah!';
  } else {
    combo = 0;
    burnedCount += 1;
    deltaPoints = 15;
    callout = 'Agak Gosong!';
  }

  const nextItems = state.items.map((item) => {
    if (item.index !== itemIndex) return item;
    if (!item.flipped) {
      return {
        ...item,
        flipped: true,
        grade,
      };
    }
    return {
      ...item,
      done: true,
      grade,
    };
  });

  const allDone = nextItems.every((i) => i.done);

  return {
    ...state,
    items: nextItems,
    phase: allDone ? 'serve' : state.phase === 'baste' || state.phase === 'fan' ? 'grill' : state.phase,
    tool: allDone ? state.tool : 'capit',
    score: state.score + deltaPoints,
    combo,
    perfectCount,
    burnedCount,
    promptText: allDone
      ? 'Semua matang! Siap disajikan!'
      : nextItems.some((i) => !i.done && i.sideA >= spec.perfectWindow[0] && !i.flipped)
        ? 'Segera balik yang sudah keemasan!'
        : 'Tunggu sisi berikutnya matang keemasan!',
    lastCallout: callout,
    lastCalloutAt: Date.now(),
  };
}

export function stepBbqSimulation(state: BbqRunState, dt: number): BbqRunState {
  if (state.phase === 'menu' || state.phase === 'serve') return state;

  const spec = BBQ_DISHES[state.dishId];
  const coolRate = state.phase === 'fan' ? 4.2 : 2.1;
  const nextHeat = Math.max(18, state.heat - coolRate * dt);

  // Heat multiplier: optimal around targetHeat range
  const heatFactor =
    nextHeat < 35
      ? 0.28
      : nextHeat > spec.targetHeat[1]
        ? 1.38
        : 0.55 + ((nextHeat - 35) / (spec.targetHeat[1] - 35)) * 0.55;

  const isCooking = state.phase === 'grill' || state.phase === 'baste';
  let burnedIncrement = 0;
  let callout = state.lastCallout;
  let calloutAt = state.lastCalloutAt;

  const items = state.items.map((item) => {
    if (!isCooking || item.done) return item;
    // Slight per-item variance so skewers mature at organic staggered intervals
    const stagger = 0.88 + (item.index % 3) * 0.12;
    const rate = spec.cookSpeed * heatFactor * stagger * (state.phase === 'baste' ? 0.35 : 1);

    if (!item.flipped) {
      const nextA = Math.min(100, item.sideA + rate * dt);
      if (nextA >= 100 && item.sideA < 100) {
        burnedIncrement += 1;
        callout = 'Awas Gosong!';
        calloutAt = Date.now();
      }
      return { ...item, sideA: nextA };
    }
    const nextB = Math.min(100, item.sideB + rate * dt);
    if (nextB >= 100 && item.sideB < 100) {
      burnedIncrement += 1;
      callout = 'Awas Gosong!';
      calloutAt = Date.now();
    }
    return { ...item, sideB: nextB };
  });

  // Auto-transition from baste -> grill if food reaches 42% cooked so player isn't stuck
  const maxCook = Math.max(...items.map((i) => Math.max(i.sideA, i.sideB)));
  let nextPhase: BbqPhase = state.phase;
  let nextTool = state.tool;
  let promptText = state.promptText;
  if (state.phase === 'baste' && maxCook >= 42) {
    nextPhase = 'grill';
    nextTool = 'capit';
    promptText = 'Bakar merata! Balik tepat saat warna emas!';
  }

  return {
    ...state,
    heat: nextHeat,
    phase: nextPhase,
    tool: nextTool,
    items,
    activeTime: state.activeTime + dt,
    burnedCount: state.burnedCount + burnedIncrement,
    promptText,
    lastCallout: callout,
    lastCalloutAt: calloutAt,
  };
}

export function calculateDishStars(state: BbqRunState): number {
  const totalActions = state.items.length * 2;
  const perfectRatio = state.perfectCount / Math.max(1, state.items.length);
  const doneCount = state.items.filter((i) => i.done).length;
  if (doneCount < state.items.length) return 1;
  if (state.burnedCount === 0 && (perfectRatio >= 0.5 || state.score >= totalActions * 145)) {
    return 3;
  }
  if (state.burnedCount <= 1 && state.score >= BBQ_DISHES[state.dishId].basePoints * state.items.length * 0.48) {
    return 2;
  }
  return 1;
}

export function calculateCookVisualColor(cook: number, baste: number): {
  r: number;
  g: number;
  b: number;
} {
  // Raw pinkish-tan -> Golden spiced brown -> Charred dark ember
  const t = Math.max(0, Math.min(1, cook / 100));
  const sauce = Math.max(0, Math.min(1, baste / 100));

  let r = 0.86;
  let g = 0.68;
  let b = 0.54;

  if (t < 0.72) {
    const k = t / 0.72;
    r = 0.86 - k * 0.14;
    g = 0.68 - k * 0.28;
    b = 0.54 - k * 0.36;
  } else {
    const k = (t - 0.72) / 0.28;
    r = 0.72 - k * 0.56;
    g = 0.4 - k * 0.31;
    b = 0.18 - k * 0.13;
  }

  // Sauce glazing warms and deepens the color
  r = r * (1 - sauce * 0.22) + 0.45 * (sauce * 0.22);
  g = g * (1 - sauce * 0.32) + 0.16 * (sauce * 0.32);
  b = b * (1 - sauce * 0.38) + 0.05 * (sauce * 0.38);

  return { r, g, b };
}

const STORAGE_KEY = 'malam_tahun_baru_save_v1';

export function getDefaultStorage(): StorageData {
  return {
    fireworksBest: 0,
    bbqBest: { sate: 0, barbekue: 0, ikan: 0, jagung: 0 },
    dishStars: { sate: 0, barbekue: 0, ikan: 0, jagung: 0 },
    muted: false,
  };
}

export function loadStorageData(): StorageData {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return getDefaultStorage();
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultStorage();
    const parsed = JSON.parse(raw) as Partial<StorageData>;
    return {
      fireworksBest: typeof parsed.fireworksBest === 'number' ? parsed.fireworksBest : 0,
      bbqBest: {
        sate: parsed.bbqBest?.sate ?? 0,
        barbekue: parsed.bbqBest?.barbekue ?? 0,
        ikan: parsed.bbqBest?.ikan ?? 0,
        jagung: parsed.bbqBest?.jagung ?? 0,
      },
      dishStars: {
        sate: parsed.dishStars?.sate ?? 0,
        barbekue: parsed.dishStars?.barbekue ?? 0,
        ikan: parsed.dishStars?.ikan ?? 0,
        jagung: parsed.dishStars?.jagung ?? 0,
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return getDefaultStorage();
  }
}

export function saveStorageData(data: StorageData): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors in sandboxed iframes
  }
}
