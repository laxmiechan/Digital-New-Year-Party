import { Eye, Flame, Pause, Sparkles, Volume2, VolumeX, Wind } from 'lucide-react';
import { BBQ_DISH_ORDER, BBQ_DISHES, POV_LABELS, POV_ORDER } from '../game/rules';
import { BbqDishId, BbqTool, HudSnapshot, PovMode } from '../game/types';
import { BbqIcon, IkanIcon, JagungIcon, SateIcon, StarIcon } from './Icons';

interface BbqHudProps {
  snap: HudSnapshot;
  onSelectDish: (dishId: BbqDishId) => void;
  onBackToMenu: () => void;
  onSelectTool: (tool: BbqTool) => void;
  onSelectPov: (pov: PovMode) => void;
  onAction: () => void;
  onSwitchToFireworks: () => void;
  onToggleMute: () => void;
  onPause: () => void;
}

export function BbqHud({
  snap,
  onSelectDish,
  onBackToMenu,
  onSelectTool,
  onSelectPov,
  onAction,
  onSwitchToFireworks,
  onToggleMute,
  onPause,
}: BbqHudProps) {
  const bbq = snap.bbq;

  const renderDishIcon = (id: BbqDishId) => {
    if (id === 'sate') return <SateIcon className="w-9 h-9" />;
    if (id === 'barbekue') return <BbqIcon className="w-9 h-9" />;
    if (id === 'ikan') return <IkanIcon className="w-9 h-9" />;
    return <JagungIcon className="w-9 h-9" />;
  };

  // Dish Selection Menu over the live glowing grill
  if (!bbq || bbq.phase === 'menu') {
    return (
      <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
        <div className="flex items-center justify-between gap-3 pointer-events-auto">
          <div className="hud-surface-warm rounded-xl px-4 py-2.5">
            <h2 className="font-display font-bold text-xl text-[#fff3e0] leading-tight">
              Dapur Bakar
            </h2>
            <p className="text-xs text-[#f5cba7]">Pilih menu malam tahun baru</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onSwitchToFireworks}
              className="hud-surface h-11 px-3.5 rounded-xl flex items-center gap-2 text-sm font-semibold text-[#ffe8a3] hover:border-[#f5b841] cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4 text-[#f5b841]" />
              Kembang Api
            </button>
            <button
              type="button"
              aria-label={snap.muted ? 'Nyalakan suara' : 'Bisukan suara'}
              onClick={onToggleMute}
              className="hud-surface-warm w-11 h-11 rounded-xl flex items-center justify-center text-[#fff3e0] cursor-pointer"
            >
              {snap.muted ? <VolumeX className="w-5 h-5 text-[#fca5a5]" /> : <Volume2 className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Bottom 4-dish selector deck */}
        <div className="pointer-events-auto self-center w-full max-w-4xl grid grid-cols-2 lg:grid-cols-4 gap-3 mb-2">
          {BBQ_DISH_ORDER.map((id) => {
            const spec = BBQ_DISHES[id];
            const stars = snap.dishStars[id] ?? 0;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectDish(id)}
                className="hud-surface-warm rounded-2xl p-4 flex flex-col items-start gap-2.5 text-left hover:border-[#ffbe76] hover:-translate-y-0.5 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <div className="w-full flex items-center justify-between">
                  {renderDishIcon(id)}
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3].map((n) => (
                      <StarIcon key={n} filled={stars >= n} className="w-4 h-4" />
                    ))}
                  </div>
                </div>
                <div>
                  <div className="font-display font-bold text-lg text-[#fff6e5] leading-snug">
                    {spec.label}
                  </div>
                  <div className="text-xs text-[#e7c6a5] mt-0.5">{spec.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const spec = BBQ_DISHES[bbq.dishId];
  const recentCallout = Date.now() - bbq.lastCalloutAt < 1300 ? bbq.lastCallout : null;

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-3 sm:p-5">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="hud-surface-warm rounded-xl px-4 py-2.5 flex items-center gap-4 pointer-events-auto">
          <div>
            <div className="text-[10px] font-semibold uppercase tracking-widest text-[#ffbe76]">
              {spec.label}
            </div>
            <div className="font-mono-num text-xl sm:text-2xl font-bold text-[#fff6e5] leading-none mt-0.5">
              {Math.round(bbq.score)}
            </div>
          </div>

          <div className="h-7 w-px bg-[#ffbe76]/25" />

          {/* Heat Gauge */}
          <div className="w-24 sm:w-28">
            <div className="flex justify-between text-[10px] font-semibold uppercase tracking-wider text-[#f5cba7]">
              <span>Bara</span>
              <span className="font-mono-num">{Math.round(bbq.heat)}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-black/50 mt-1 overflow-hidden relative">
              <div
                className="h-full transition-all duration-100 rounded-full"
                style={{
                  width: `${Math.round(bbq.heat)}%`,
                  background:
                    bbq.heat >= spec.targetHeat[0] && bbq.heat <= spec.targetHeat[1]
                      ? '#22c55e'
                      : bbq.heat > spec.targetHeat[1]
                        ? '#ef4444'
                        : '#f59e0b',
                }}
              />
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onBackToMenu}
            className="hud-surface-warm h-11 px-3 rounded-xl text-xs sm:text-sm font-semibold text-[#ffe8cc] cursor-pointer whitespace-nowrap"
          >
            Menu
          </button>
          <button
            type="button"
            onClick={onSwitchToFireworks}
            className="hud-surface h-11 px-3 rounded-xl flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#ffe8a3] cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 text-[#f5b841]" />
            <span className="hidden sm:inline">Kembang Api</span>
          </button>
          <button
            type="button"
            aria-label={snap.muted ? 'Nyalakan suara' : 'Bisukan suara'}
            onClick={onToggleMute}
            className="hud-surface-warm w-11 h-11 rounded-xl flex items-center justify-center text-[#fff3e0] cursor-pointer"
          >
            {snap.muted ? <VolumeX className="w-5 h-5 text-[#fca5a5]" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <button
            type="button"
            aria-label="Jeda permainan"
            onClick={onPause}
            className="hud-surface-warm w-11 h-11 rounded-xl flex items-center justify-center text-[#fff3e0] cursor-pointer"
          >
            <Pause className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Center Step Instruction & Callout */}
      <div className="flex flex-col items-center gap-1.5 -mt-auto">
        <div className="hud-surface-warm rounded-xl px-4 py-1.5 text-xs sm:text-sm font-semibold text-[#ffecd1] hud-text-shadow">
          {bbq.promptText}
        </div>
        {recentCallout && (
          <div className="font-display font-extrabold text-2xl sm:text-3xl text-[#fde047] hud-text-shadow">
            {recentCallout}
          </div>
        )}
      </div>

      {/* Bottom Grill Dock: Cook Meters + 3 Tools + POV + Action */}
      <div className="flex flex-col items-center gap-2 mt-auto">
        {/* Per-item cook maturity bar strip */}
        {bbq.phase !== 'fan' && (
          <div className="hud-surface-warm rounded-xl px-3 py-2 flex items-center gap-2.5 max-w-[min(640px,96vw)]">
            {bbq.items.map((item) => {
              const cook = item.flipped ? item.sideB : item.sideA;
              const isPerfect = cook >= spec.perfectWindow[0] && cook <= spec.perfectWindow[1];
              const isBurn = cook >= spec.burnThreshold;
              return (
                <div key={item.index} className="w-12 sm:w-16 flex flex-col gap-1">
                  <div className="flex justify-between text-[10px] font-mono-num text-[#f5cba7]">
                    <span>#{item.index + 1}</span>
                    <span>{item.done ? 'OK' : item.flipped ? 'B' : 'A'}</span>
                  </div>
                  <div className="h-2.5 rounded-full bg-black/55 overflow-hidden relative">
                    {/* Golden target zone indicator */}
                    <div
                      className="absolute top-0 bottom-0 bg-[#fde047]/35"
                      style={{
                        left: `${spec.perfectWindow[0]}%`,
                        width: `${spec.perfectWindow[1] - spec.perfectWindow[0]}%`,
                      }}
                    />
                    <div
                      className="h-full transition-all duration-100 rounded-full"
                      style={{
                        width: `${item.done ? 100 : Math.round(cook)}%`,
                        backgroundColor: item.done
                          ? '#22c55e'
                          : isBurn
                            ? '#ef4444'
                            : isPerfect
                              ? '#fde047'
                              : '#fb923c',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Unified Tool + POV + Action Bar */}
        <div className="pointer-events-auto hud-surface-warm rounded-2xl p-2 flex flex-wrap items-center justify-center gap-2 max-w-[min(860px,96vw)]">
          <div className="flex items-center gap-1 bg-black/30 rounded-xl p-1">
            {(
              [
                { id: 'kipas', label: 'Kipas', Icon: Wind },
                { id: 'kuas', label: 'Oles', Icon: Sparkles },
                { id: 'capit', label: 'Balik', Icon: Flame },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = bbq.tool === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onSelectTool(id);
                  }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#ff9f43] text-[#1f1208]' : 'text-[#f5e1c8] hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-black/30 rounded-xl p-1">
            <Eye className="w-4 h-4 text-[#ffbe76] mx-1.5 hidden sm:block" />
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
                  className={`px-2.5 py-2 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    active ? 'bg-[#fde047] text-[#1c1306]' : 'text-[#e7d3bc] hover:bg-white/10'
                  }`}
                >
                  {POV_LABELS[p].bbq.replace('POV ', '')}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onAction();
            }}
            className="px-5 py-2.5 rounded-xl bg-[#f59e0b] hover:bg-[#fbbf24] active:scale-95 text-[#1f1208] font-display font-bold text-sm cursor-pointer whitespace-nowrap"
          >
            {bbq.tool === 'kipas' ? 'Kipas!' : bbq.tool === 'kuas' ? 'Oles!' : 'Balik!'}
          </button>
        </div>
      </div>
    </div>
  );
}
