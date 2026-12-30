import { useEffect, useRef, useState } from 'react';
import { BbqHud } from './components/BbqHud';
import { FireworksHud } from './components/FireworksHud';
import { StatusModal } from './components/StatusModal';
import { TitleOverlay } from './components/TitleOverlay';
import { GameEngine } from './game/engine';
import { INITIAL_COUNTDOWN_SECONDS } from './game/rules';
import { HudSnapshot } from './game/types';

const INITIAL_SNAPSHOT: HudSnapshot = {
  screen: 'title',
  mode: 'fireworks',
  fireworkType: 'skyrocket',
  pov: 'hand',
  score: 0,
  bestScore: 0,
  combo: 0,
  comboTimer: 0,
  finaleCharge: 35,
  finaleActive: false,
  countdownSeconds: INITIAL_COUNTDOWN_SECONDS,
  midnightCelebration: false,
  muted: false,
  shellsLaunched: 0,
  petasanThrown: 0,
  sparklerActive: false,
  bbq: null,
  dishStars: { sate: 0, barbekue: 0, ikan: 0, jagung: 0 },
  toast: null,
  results: null,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    let engine: GameEngine;
    try {
      engine = new GameEngine(el, (next) => {
        setSnap(next);
      });
    } catch (error) {
      console.error('Unable to initialize the 3D game:', error);
      setLoadFailed(true);
      return;
    }
    engineRef.current = engine;

    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const modeParam = params.get('mode') === 'bbq' ? 'bbq' : 'fireworks';
      engine.startGame(modeParam);
    }

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  if (loadFailed) {
    return (
      <main className="min-h-screen w-full bg-[#090d1a] text-[#fff6e5] flex items-center justify-center p-6">
        <section role="alert" className="max-w-md text-center rounded-2xl border border-[#f5b841]/40 bg-white/5 p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#f5b841]">Digital New Year Party</p>
          <h1 className="mt-3 text-2xl font-bold">Game 3D belum bisa dimuat</h1>
          <p className="mt-4 text-sm leading-relaxed text-[#e6dfd1]">
            Game ini memerlukan WebGL 2. Coba buka dengan Chrome, Safari, atau Firefox terbaru,
            aktifkan akselerasi grafis jika tersedia, atau gunakan perangkat lain.
          </p>
          <button type="button" onClick={() => window.location.reload()} className="mt-6 rounded-xl bg-[#f5b841] px-5 py-3 font-bold text-[#1a1207]">
            Coba lagi
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#090d1a]">
      {/* Isolated WebGL canvas mount — React re-renders never tear down the renderer */}
      <div
        ref={mountRef}
        data-testid="game-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {snap.screen === 'title' && (
        <TitleOverlay onStart={(mode) => engineRef.current?.startGame(mode)} />
      )}

      {snap.screen === 'playing' && snap.mode === 'fireworks' && (
        <FireworksHud
          snap={snap}
          onSelectType={(t) => engineRef.current?.setFireworkType(t)}
          onSelectPov={(p) => engineRef.current?.setPov(p)}
          onAction={() => engineRef.current?.triggerPrimaryAction()}
          onFinale={() => engineRef.current?.triggerGrandFinale()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
          onSwitchToBbq={() => engineRef.current?.switchMode('bbq')}
        />
      )}

      {snap.screen === 'playing' && snap.mode === 'bbq' && (
        <BbqHud
          snap={snap}
          onSelectDish={(id) => engineRef.current?.startBbqDish(id)}
          onBackToMenu={() => engineRef.current?.backToBbqMenu()}
          onSelectTool={(t) => engineRef.current?.setBbqTool(t)}
          onSelectPov={(p) => engineRef.current?.setPov(p)}
          onAction={() => engineRef.current?.triggerPrimaryAction()}
          onSwitchToFireworks={() => engineRef.current?.switchMode('fireworks')}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => engineRef.current?.setPaused(true)}
        />
      )}

      <StatusModal
        snap={snap}
        onResume={() => engineRef.current?.setPaused(false)}
        onRestart={() => engineRef.current?.restartCurrent()}
        onTitle={() => engineRef.current?.goToTitle()}
        onBbqMenu={() => engineRef.current?.backToBbqMenu()}
        onSwitchMode={(m) => engineRef.current?.switchMode(m)}
      />
    </main>
  );
}
