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

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;

    const engine = new GameEngine(el, (next) => {
      setSnap(next);
    });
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
