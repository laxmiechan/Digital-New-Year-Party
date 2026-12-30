export type GameScreen = 'title' | 'playing' | 'paused' | 'gameover';

export type GameMode = 'fireworks' | 'bbq';

export type FireworkType = 'sparkler' | 'petasan' | 'skyrocket';

export type PovMode = 'hand' | 'courtyard' | 'sky';

export type BbqDishId = 'sate' | 'barbekue' | 'ikan' | 'jagung';

export type BbqTool = 'kipas' | 'kuas' | 'capit';

export type BbqPhase = 'menu' | 'fan' | 'baste' | 'grill' | 'serve';

export type ShellPattern = 'peony' | 'willow' | 'chrysanthemum' | 'ring' | 'double' | 'heart';

export type FlipGrade = 'sempurna' | 'mantap' | 'kurang' | 'gosong';

export interface FireworkSpec {
  id: FireworkType;
  label: string;
  shortHint: string;
  basePoints: number;
  finaleCharge: number;
  cooldown: number;
  accent: string;
}

export interface BbqDishSpec {
  id: BbqDishId;
  label: string;
  subtitle: string;
  sauceLabel: string;
  itemCount: number;
  cookSpeed: number;
  targetHeat: [number, number];
  perfectWindow: [number, number];
  burnThreshold: number;
  basePoints: number;
  accent: string;
}

export interface BbqItemState {
  index: number;
  sideA: number; // 0..100
  sideB: number; // 0..100
  basteA: number; // 0..100
  basteB: number; // 0..100
  flipped: boolean; // false = cooking sideA, true = cooking sideB
  done: boolean;
  grade: FlipGrade | null;
}

export interface BbqRunState {
  dishId: BbqDishId;
  phase: BbqPhase;
  tool: BbqTool;
  heat: number; // 0..100
  fanProgress: number; // 0..100
  basteProgress: number; // 0..100
  items: BbqItemState[];
  activeTime: number;
  score: number;
  combo: number;
  perfectCount: number;
  burnedCount: number;
  promptText: string;
  lastCallout: string | null;
  lastCalloutAt: number;
}

export interface ResultsSnapshot {
  mode: GameMode;
  title: string;
  subtitle: string;
  score: number;
  best: number;
  stars: number; // 1..3
  stats: { label: string; value: string }[];
  dishId?: BbqDishId;
  isNewBest: boolean;
}

export interface HudSnapshot {
  screen: GameScreen;
  mode: GameMode;
  fireworkType: FireworkType;
  pov: PovMode;
  score: number;
  bestScore: number;
  combo: number;
  comboTimer: number; // 0..1
  finaleCharge: number; // 0..100
  finaleActive: boolean;
  countdownSeconds: number;
  midnightCelebration: boolean;
  muted: boolean;
  shellsLaunched: number;
  petasanThrown: number;
  sparklerActive: boolean;
  bbq: BbqRunState | null;
  dishStars: Record<BbqDishId, number>;
  toast: string | null;
  results: ResultsSnapshot | null;
}

export interface StorageData {
  fireworksBest: number;
  bbqBest: Record<BbqDishId, number>;
  dishStars: Record<BbqDishId, number>;
  muted: boolean;
}
