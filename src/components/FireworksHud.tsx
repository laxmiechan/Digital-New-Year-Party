import { useState } from 'react';
import { ChevronDown, ChevronUp, Eye, Flame, Pause, Sparkles, Volume2, VolumeX, Zap } from 'lucide-react';
import { FIREWORK_ORDER, FIREWORK_SPECS, formatCountdown, POV_LABELS, POV_ORDER } from '../game/rules';
import { FireworkType, HudSnapshot, PovMode } from '../game/types';
import { PetasanIcon, SkyrocketIcon, SparklerIcon } from './Icons';

interface FireworksHudProps {
  snap: HudSnapshot;
  onSelectType: (t: FireworkType) => void;
  onSelectPov: (p: PovMode) => void;
  onAction: () => void;
  onFinale: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onSwitchToBbq: () => void;
}

export function FireworksHud({
  snap,
  onSelectType,
  onSelectPov,
  onAction,
  onFinale,
  onToggleMute,
  onPause,
  onSwitchToBbq,
}: FireworksHudProps) {
  const [dockOpen, setDockOpen] = useState(true);

  const renderFwIcon = (id: FireworkType) => {
    if (id === 'sparkler') return <SparklerIcon className="w-5 h-5" />;
    if (id === 'petasan') return <PetasanIcon className="w-5 h-5" />;
    return <SkyrocketIcon className="w-5 h-5" />;
  };

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Perimeter Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left Compact Score & Countdown Cluster */}
        <div className="hud-surface rounded-xl px-4 py-2.5 flex items-center gap-4 sm:gap-5 pointer-events-auto">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#f5b841]/90">
              Skor
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#fff6e5] leading-none mt-0.5">
              {snap.score}
            </div>
          </div>

          <div className="h-7 w-px bg-[#ffd166]/20" />

          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#7dd3fc]">
              Combo
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#fff6e5] leading-none mt-0.5">
              {snap.combo > 1 ? `x${snap.combo}` : '—'}
            </div>
          </div>

          <div className="hidden sm:block h-7 w-px bg-[#ffd166]/20" />

          <div className="hidden sm:block">
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#fb923c]">
              {snap.midnightCelebration ? 'Tahun Baru!' : 'Menuju 00:00'}
            </div>
            <div className="font-mono-num text-xl font-bold text-[#fff6e5] leading-none mt-0.5">
              {snap.midnightCelebration ? '00:00' : formatCountdown(snap.countdownSeconds)}
            </div>
          </div>
        </div>

        {/* Top-Right Utility Controls */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onSwitchToBbq();
            }}
            className="hud-surface-warm h-11 px-3.5 rounded-xl flex items-center gap-2 text-sm font-semibold text-[#ffe8cc] hover:border-[#ffbe76] cursor-pointer whitespace-nowrap"
          >
            <Flame className="w-4 h-4 text-[#ff8c42]" />
            <span className="hidden sm:inline">Dapur Bakar</span>
          </button>

          <button
            type="button"
            aria-label={snap.muted ? 'Nyalakan suara' : 'Bisukan suara'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="hud-surface w-11 h-11 rounded-xl flex items-center justify-center text-[#fff6e5] hover:border-[#f5b841] cursor-pointer"
          >
            {snap.muted ? <VolumeX className="w-5 h-5 text-[#fca5a5]" /> : <Volume2 className="w-5 h-5" />}
          </button>

          <button
            type="button"
            aria-label="Jeda permainan"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="hud-surface w-11 h-11 rounded-xl flex items-center justify-center text-[#fff6e5] hover:border-[#f5b841] cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Transient Event Toast */}
      {snap.toast && (
        <div className="self-center mt-2 px-5 py-2 rounded-xl hud-surface border-[#f5b841]/60 font-display font-bold text-lg text-[#fde68a] hud-text-shadow">
          {snap.toast}
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="flex flex-col items-center gap-1.5 mt-auto">
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            setDockOpen((o) => !o);
          }}
          className="pointer-events-auto hud-surface rounded-lg px-3 py-1 text-[11px] font-semibold text-[#f5d89a] flex items-center gap-1 cursor-pointer hover:border-[#f5b841]"
          aria-expanded={dockOpen}
        >
          {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
          {dockOpen ? 'Sembunyikan' : 'Kontrol'}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto hud-surface rounded-2xl p-1.5 sm:p-2 flex flex-wrap lg:flex-nowrap items-center justify-center gap-1.5 sm:gap-2 max-w-[min(1120px,96vw)]">
            {/* 3 Firework Types */}
            <div className="flex items-center gap-1 bg-black/35 rounded-xl p-1">
              {FIREWORK_ORDER.map((id, idx) => {
                const spec = FIREWORK_SPECS[id];
                const active = snap.fireworkType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectType(id);
                    }}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#f5b841] text-[#1a1207]'
                        : 'text-[#e6dfd1] hover:bg-white/10'
                    }`}
                  >
                    {renderFwIcon(id)}
                    <span className="hidden md:inline">{id === 'skyrocket' ? 'Api Besar' : spec.label}</span>
                    <span className="md:hidden">{id === 'skyrocket' ? 'Langit' : spec.label}</span>
                    <span className="hidden xl:inline text-[10px] opacity-65 font-mono-num">{idx + 1}</span>
                  </button>
                );
              })}
            </div>

            <div className="hidden lg:block h-7 w-px bg-[#ffd166]/20" />

            {/* 3 POV Switches */}
            <div className="flex items-center gap-1 bg-black/35 rounded-xl p-1">
              <Eye className="w-4 h-4 text-[#7dd3fc] mx-1 hidden sm:block" />
              {POV_ORDER.map((p) => {
                const active = snap.pov === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSelectPov(p);
                    }}
                    className={`px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#38bdf8] text-[#061826]'
                        : 'text-[#cbd5e1] hover:bg-white/10'
                    }`}
                  >
                    {POV_LABELS[p].fireworks.replace('POV ', '')}
                  </button>
                );
              })}
            </div>

            {/* Grand Finale Button */}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onFinale();
              }}
              disabled={snap.finaleActive}
              className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-transform active:scale-95 ${
                snap.finaleActive
                  ? 'bg-[#ef4444]/40 text-[#fecaca]'
                  : snap.finaleCharge >= 100
                    ? 'bg-[#ef4444] text-white'
                    : 'bg-white/10 text-[#fde68a] hover:bg-white/15'
              }`}
            >
              <Zap className="w-4 h-4" />
              <span>{snap.finaleActive ? 'Finale!' : `Finale ${snap.finaleCharge}%`}</span>
            </button>

            {/* Primary Touch Action Trigger */}
            <button
              type="button"
              onClick={(e) => {
                e.currentTarget.blur();
                onAction();
              }}
              className="px-4 py-2 rounded-xl bg-[#f5b841] hover:bg-[#ffcc5c] active:scale-95 text-[#1a1207] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              {snap.fireworkType === 'sparkler'
                ? 'Goyang'
                : snap.fireworkType === 'petasan'
                  ? 'Lempar'
                  : 'Luncurkan'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
