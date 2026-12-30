import { Flame, Sparkles } from 'lucide-react';
import { GameMode } from '../game/types';
import { TitleEmblemSvg } from './Icons';

interface TitleOverlayProps {
  onStart: (mode: GameMode) => void;
}

export function TitleOverlay({ onStart }: TitleOverlayProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-6 md:p-10 pointer-events-none">
      {/* Upper scrim for clean legibility without hiding the live 3D sky fireworks */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 22% 42%, rgba(9,13,26,0.68) 0%, rgba(9,13,26,0.22) 48%, rgba(9,13,26,0.08) 100%)',
        }}
      />

      <div className="h-4" />

      {/* Left-third negative space composition leaving right bay & skyline wide open */}
      <div className="relative z-10 max-w-md flex flex-col items-center md:items-start gap-5 pointer-events-auto">
        <TitleEmblemSvg />

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full max-w-[360px]">
          <button
            type="button"
            data-start="true"
            onClick={() => onStart('fireworks')}
            className="flex-1 flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-[#f5b841] hover:bg-[#ffcc5c] active:scale-[0.98] text-[#1a1207] font-display font-bold text-base shadow-[0_10px_28px_rgba(245,184,65,0.34)] transition-transform duration-150 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-5 h-5" />
            Main Kembang Api
          </button>

          <button
            type="button"
            onClick={() => onStart('bbq')}
            className="flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl hud-surface-warm hover:border-[#ffbe76] active:scale-[0.98] text-[#ffe8cc] font-display font-bold text-base transition-transform duration-150 cursor-pointer whitespace-nowrap"
          >
            <Flame className="w-5 h-5 text-[#ff8c42]" />
            Dapur Bakar
          </button>
        </div>
      </div>

      {/* Single flat bottom safe-margin control hint */}
      <div className="relative z-10 flex justify-center md:justify-start">
        <p className="text-xs md:text-sm text-[#e6dfd1]/85 hud-text-shadow tracking-wide">
          Sentuh / Klik untuk beraksi · Geser untuk arahkan tangan · V Ganti POV · Esc Jeda
        </p>
      </div>
    </div>
  );
}
