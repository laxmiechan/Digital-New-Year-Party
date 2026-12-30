export function SparklerIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M5 19L14.5 9.5" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
      <path d="M14 5V2M19 10H22M17.5 6.5L19.8 4.2M17.5 13.5L19.8 15.8M10.5 6.5L8.2 4.2" stroke="#ffd166" strokeWidth="1.9" strokeLinecap="round" />
      <circle cx="14.5" cy="9.5" r="2.6" fill="#fff3b0" stroke="#f59e0b" strokeWidth="1.4" />
    </svg>
  );
}

export function PetasanIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="6" y="8" width="12" height="12" rx="2.5" fill="#dc2626" stroke="#7f1d1d" strokeWidth="1.5" />
      <rect x="6" y="12.5" width="12" height="3" fill="#f5b841" />
      <path d="M12 8C12 5.5 14 4.5 16 4" stroke="#d9f99d" strokeWidth="1.8" strokeLinecap="round" />
      <circle cx="17" cy="4" r="2" fill="#fde047" />
    </svg>
  );
}

export function SkyrocketIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <path d="M12 2L16.5 8H7.5L12 2Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="1.3" strokeLinejoin="round" />
      <rect x="9" y="8" width="6" height="9.5" rx="1" fill="#38bdf8" stroke="#0c4a6e" strokeWidth="1.3" />
      <path d="M9 12.5H15" stroke="#fde047" strokeWidth="2" />
      <path d="M12 17.5V22" stroke="#f5b841" strokeWidth="2" strokeLinecap="round" />
      <path d="M9 17.5L7 20.5M15 17.5L17 20.5" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function SateIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path d="M4 24L24 4" stroke="#e5c88c" strokeWidth="2.2" strokeLinecap="round" />
      <rect x="16" y="7" width="6" height="5" rx="2" transform="rotate(-45 16 7)" fill="#b45309" stroke="#451a03" strokeWidth="1.2" />
      <rect x="11" y="12" width="6" height="5" rx="2" transform="rotate(-45 11 12)" fill="#d97706" stroke="#451a03" strokeWidth="1.2" />
      <rect x="6" y="17" width="6" height="5" rx="2" transform="rotate(-45 6 17)" fill="#92400e" stroke="#451a03" strokeWidth="1.2" />
    </svg>
  );
}

export function BbqIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <ellipse cx="14" cy="14" rx="10" ry="6.8" fill="#b91c1c" stroke="#450a0a" strokeWidth="1.5" />
      <path d="M9 11L11 17M14 10L16 18M19 11L20.5 16" stroke="#fca5a5" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M8 22C10 20 12 20 14 22C16 20 18 20 20 22" stroke="#fb923c" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function IkanIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <path d="M4 14C7.5 8 15 8 19.5 14C15 20 7.5 20 4 14Z" fill="#d97706" stroke="#451a03" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M19 14L24.5 9.5V18.5L19 14Z" fill="#b45309" stroke="#451a03" strokeWidth="1.4" strokeLinejoin="round" />
      <circle cx="9.2" cy="13" r="1.2" fill="#1c1917" />
      <path d="M12.5 11.2L14 16.5M15.5 11.5L16.8 16.2" stroke="#451a03" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

export function JagungIcon({ className = 'w-7 h-7' }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={className} fill="none" aria-hidden="true">
      <rect x="9.5" y="4" width="9" height="16" rx="4.5" fill="#eab308" stroke="#713f12" strokeWidth="1.5" />
      <path d="M10 9.5H18M10 13.5H18M10 17H18M14 4.5V19.5" stroke="#a16207" strokeWidth="1.1" />
      <path d="M11 20L8 25M17 20L20 25M14 20V25" stroke="#4d7c0f" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function StarIcon({ filled = false, className = 'w-4 h-4' }: { filled?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill={filled ? '#fbbf24' : 'rgba(255,255,255,0.14)'} stroke={filled ? '#92400e' : 'rgba(255,255,255,0.3)'} strokeWidth="1.5" aria-hidden="true">
      <path d="M12 2.8L14.9 8.7L21.4 9.6L16.7 14.2L17.8 20.6L12 17.6L6.2 20.6L7.3 14.2L2.6 9.6L9.1 8.7L12 2.8Z" strokeLinejoin="round" />
    </svg>
  );
}

export function TitleEmblemSvg() {
  return (
    <svg
      viewBox="0 0 420 156"
      className="w-full max-w-[390px] h-auto drop-shadow-[0_8px_22px_rgba(0,0,0,0.85)]"
      role="img"
      aria-label="Malam Tahun Baru"
    >
      {/* Festive starburst crest */}
      <g transform="translate(210, 32)">
        <path
          d="M0 -24V-10M0 10V24M-24 0H-10M10 0H24M-17 -17L-7 -7M7 7L17 17M17 -17L7 -7M-7 7L-17 17"
          stroke="#fbbf24"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="0" cy="0" r="5" fill="#fff3b0" stroke="#d97706" strokeWidth="1.6" />
      </g>

      {/* Main Title Typography */}
      <text
        x="210"
        y="94"
        textAnchor="middle"
        fill="#fff6e5"
        stroke="#0a0e1b"
        strokeWidth="7"
        paintOrder="stroke fill"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontWeight="800"
        fontSize="50"
        letterSpacing="-1"
      >
        Malam Tahun
      </text>
      <text
        x="210"
        y="138"
        textAnchor="middle"
        fill="#fbbf24"
        stroke="#0a0e1b"
        strokeWidth="7"
        paintOrder="stroke fill"
        fontFamily="Bricolage Grotesque, system-ui, sans-serif"
        fontWeight="800"
        fontSize="48"
        letterSpacing="1.5"
      >
        BARU
      </text>

      {/* Gold accent lines framing BARU */}
      <line x1="68" y1="122" x2="128" y2="122" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="292" y1="122" x2="352" y2="122" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
