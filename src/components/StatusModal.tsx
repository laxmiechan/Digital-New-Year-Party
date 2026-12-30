import { Play, RotateCcw, Sparkles, Utensils } from 'lucide-react';
import { HudSnapshot } from '../game/types';
import { StarIcon } from './Icons';

interface StatusModalProps {
  snap: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onTitle: () => void;
  onBbqMenu: () => void;
  onSwitchMode: (mode: 'fireworks' | 'bbq') => void;
}

export function StatusModal({
  snap,
  onResume,
  onRestart,
  onTitle,
  onBbqMenu,
  onSwitchMode,
}: StatusModalProps) {
  if (snap.screen === 'paused') {
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/55">
        <div className="hud-surface-dark rounded-2xl p-6 sm:p-7 w-full max-w-sm flex flex-col gap-5">
          <div className="text-center">
            <h2 className="font-display font-extrabold text-2xl text-[#fff6e5]">Jeda</h2>
            <p className="text-sm text-[#cbbda4] mt-1">
              {snap.mode === 'fireworks' ? 'Perayaan Kembang Api' : 'Dapur Bakar'}
            </p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-3 rounded-xl bg-[#f5b841] hover:bg-[#ffcc5c] text-[#1a1207] font-display font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Lanjutkan
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-3 rounded-xl hud-surface hover:border-[#f5b841] text-[#fff6e5] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Ulangi
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode(snap.mode === 'fireworks' ? 'bbq' : 'fireworks')}
              className="w-full py-3 rounded-xl hud-surface-warm text-[#ffe8cc] font-semibold flex items-center justify-center gap-2 cursor-pointer"
            >
              {snap.mode === 'fireworks' ? (
                <>
                  <Utensils className="w-4 h-4 text-[#ff9f43]" />
                  Pindah ke Dapur Bakar
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4 text-[#f5b841]" />
                  Pindah ke Kembang Api
                </>
              )}
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="w-full py-2.5 text-sm text-[#cbbda4] hover:text-[#fff6e5] cursor-pointer"
            >
              Menu Utama
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (snap.screen === 'gameover' && snap.results) {
    const r = snap.results;
    return (
      <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-black/60">
        <div className="hud-surface-dark rounded-2xl p-6 sm:p-7 w-full max-w-md flex flex-col items-center gap-5 text-center">
          <div className="flex items-center gap-1.5">
            {[1, 2, 3].map((n) => (
              <StarIcon key={n} filled={r.stars >= n} className="w-10 h-10" />
            ))}
          </div>

          <div>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl text-[#fff6e5]">
              {r.title}
            </h2>
            <p className="text-sm text-[#d9c7ad] mt-1">{r.subtitle}</p>
            {r.isNewBest && (
              <p className="text-xs font-semibold text-[#fde047] mt-1.5">Rekor Baru!</p>
            )}
          </div>

          <div className="w-full grid grid-cols-3 gap-2.5">
            {r.stats.map((st) => (
              <div key={st.label} className="rounded-xl bg-white/6 border border-white/10 py-3 px-2">
                <div className="text-[10px] uppercase tracking-wider text-[#cbbda4] font-semibold">
                  {st.label}
                </div>
                <div className="font-mono-num text-lg sm:text-xl font-bold text-[#fff6e5] mt-1">
                  {st.value}
                </div>
              </div>
            ))}
          </div>

          <div className="w-full flex flex-col sm:flex-row gap-2.5">
            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="flex-1 py-3 rounded-xl bg-[#f5b841] hover:bg-[#ffcc5c] text-[#1a1207] font-display font-bold cursor-pointer"
            >
              Masak Lagi
            </button>
            <button
              type="button"
              onClick={onBbqMenu}
              className="flex-1 py-3 rounded-xl hud-surface-warm text-[#ffe8cc] font-semibold cursor-pointer"
            >
              Menu Lain
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSwitchMode('fireworks')}
            className="text-xs font-semibold text-[#fde68a] hover:underline cursor-pointer"
          >
            Lanjut Main Kembang Api
          </button>
        </div>
      </div>
    );
  }

  return null;
}
