import React from 'react';
import type { GameId } from '../types/game';

interface GameArtworkProps {
  gameId: GameId;
  imagePath?: string;
  title: string;
  className?: string;
}

export const GameEmblemSvg: React.FC<{ gameId: GameId; className?: string }> = ({
  gameId,
  className = 'w-14 h-14',
}) => {
  switch (gameId) {
    case 'cricket':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="42" width="48" height="10" rx="3" fill="#15803D" stroke="#17171A" strokeWidth="2.5" />
          <path d="M22 42V18M32 42V18M42 42V18" stroke="#D97706" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M20 18H31M33 18H44" stroke="#B45309" strokeWidth="3" strokeLinecap="round" />
          <circle cx="46" cy="28" r="9" fill="#E54826" stroke="#17171A" strokeWidth="2.5" />
          <path d="M40 23C43 27 43 29 40 33M52 23C49 27 49 29 52 33" stroke="#FFF7ED" strokeWidth="1.8" strokeDasharray="2 2" />
        </svg>
      );
    case 'football':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="12" width="48" height="22" rx="3" fill="#15803D" stroke="#17171A" strokeWidth="2.4" />
          <path d="M16 34V18H48V34" stroke="#FFFFFF" strokeWidth="2.6" strokeLinejoin="round" />
          <path d="M24 18V34M32 18V34M40 18V34M16 26H48" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="1.4" />
          <circle cx="32" cy="43" r="13" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.6" />
          <polygon points="32,37 37,41 35,47 29,47 27,41" fill="#17171A" />
          <path d="M32 30V37M44 40L37 41M39 54L35 47M25 54L29 47M20 40L27 41" stroke="#17171A" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'shooting':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="17" fill="#E54826" />
          <circle cx="32" cy="32" r="10" fill="#FFFFFF" />
          <circle cx="32" cy="32" r="4.5" fill="#17171A" />
          <path d="M32 4V12M32 52V60M4 32H12M52 32H60" stroke="#17171A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'darts':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <circle cx="32" cy="32" r="24" fill="#17171A" stroke="#17171A" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="20" fill="#15803D" stroke="#F8FAFC" strokeWidth="1.8" />
          <circle cx="32" cy="32" r="13" fill="#E54826" stroke="#F8FAFC" strokeWidth="1.5" />
          <circle cx="32" cy="32" r="5" fill="#FACC15" stroke="#17171A" strokeWidth="1.5" />
          <path d="M49 15L34 30" stroke="#F8FAFC" strokeWidth="3" strokeLinecap="round" />
          <polygon points="48,10 54,10 54,16" fill="#E54826" stroke="#17171A" strokeWidth="1.5" />
        </svg>
      );
    case 'badminton':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <path d="M22 14L44 26L34 40L16 24L22 14Z" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M22 14L34 36M28 17L38 33M19 19L32 38" stroke="#94A3B8" strokeWidth="1.5" />
          <circle cx="44" cy="40" r="7" fill="#15803D" stroke="#17171A" strokeWidth="2.5" />
          <path d="M8 52H56" stroke="#17171A" strokeWidth="2.5" strokeLinecap="round" strokeDasharray="4 4" />
        </svg>
      );
    case 'hoops':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="10" width="44" height="26" rx="4" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.5" />
          <rect x="23" y="18" width="18" height="12" rx="1.5" stroke="#EA580C" strokeWidth="2.2" />
          <ellipse cx="32" cy="36" rx="12" ry="3.5" fill="#EA580C" stroke="#17171A" strokeWidth="2" />
          <path d="M21 37L25 52H39L43 37" stroke="#17171A" strokeWidth="2" strokeDasharray="3 2" />
          <circle cx="48" cy="45" r="9" fill="#EA580C" stroke="#17171A" strokeWidth="2.5" />
          <path d="M40 45H56M48 36V54" stroke="#17171A" strokeWidth="1.6" />
        </svg>
      );
    case 'memory':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="14" width="24" height="34" rx="5" transform="rotate(-8 10 14)" fill="#DBEAFE" stroke="#17171A" strokeWidth="2.5" />
          <rect x="28" y="12" width="26" height="36" rx="5" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.5" />
          <path d="M41 22L44 28L50 29L45.5 33.5L46.5 39.5L41 36.5L35.5 39.5L36.5 33.5L32 29L38 28L41 22Z" fill="#2563EB" stroke="#17171A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'maths':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="10" y="10" width="20" height="20" rx="4" fill="#EFF6FF" stroke="#17171A" strokeWidth="2.5" />
          <rect x="34" y="10" width="20" height="20" rx="4" fill="#2563EB" stroke="#17171A" strokeWidth="2.5" />
          <rect x="10" y="34" width="20" height="20" rx="4" fill="#FFFFFF" stroke="#17171A" strokeWidth="2.5" />
          <rect x="34" y="34" width="20" height="20" rx="4" fill="#FEF3C7" stroke="#17171A" strokeWidth="2.5" />
          <path d="M20 15V25M15 20H25" stroke="#17171A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M39 20H49" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M16 40L24 48M24 40L16 48" stroke="#17171A" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M39 42H49M39 47H49" stroke="#17171A" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'spellbee':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <polygon points="32,20 42,26 42,38 32,44 22,38 22,26" fill="#F59E0B" stroke="#17171A" strokeWidth="2.5" />
          <polygon points="32,6 40,10.5 40,19.5 32,24 24,19.5 24,10.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
          <polygon points="32,40 40,44.5 40,53.5 32,58 24,53.5 24,44.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
          <polygon points="18,14 26,18.5 26,27.5 18,32 10,27.5 10,18.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
          <polygon points="46,14 54,18.5 54,27.5 46,32 38,27.5 38,18.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
          <polygon points="18,32 26,36.5 26,45.5 18,50 10,45.5 10,36.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
          <polygon points="46,32 54,36.5 54,45.5 46,50 38,45.5 38,36.5" fill="#FEF3C7" stroke="#17171A" strokeWidth="2" />
        </svg>
      );
    case 'wordle':
      return (
        <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden="true">
          <rect x="8" y="14" width="14" height="14" rx="2.5" fill="#15803D" stroke="#17171A" strokeWidth="2" />
          <rect x="25" y="14" width="14" height="14" rx="2.5" fill="#D97706" stroke="#17171A" strokeWidth="2" />
          <rect x="42" y="14" width="14" height="14" rx="2.5" fill="#64748B" stroke="#17171A" strokeWidth="2" />
          <rect x="8" y="34" width="14" height="14" rx="2.5" fill="#15803D" stroke="#17171A" strokeWidth="2" />
          <rect x="25" y="34" width="14" height="14" rx="2.5" fill="#15803D" stroke="#17171A" strokeWidth="2" />
          <rect x="42" y="34" width="14" height="14" rx="2.5" fill="#15803D" stroke="#17171A" strokeWidth="2" />
        </svg>
      );
  }
};

export const GameCardVisual: React.FC<GameArtworkProps> = ({
  gameId,
  imagePath,
  title,
  className = '',
}) => {
  const [failed, setFailed] = React.useState(false);

  if (imagePath && !failed) {
    return (
      <div className={`relative overflow-hidden bg-[#ECEAE3] ${className}`}>
        <img
          src={imagePath}
          alt={`${title} illustration`}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  const patternBg: Record<GameId, string> = {
    cricket: 'from-emerald-50 to-amber-50',
    football: 'from-emerald-50 to-sky-50',
    shooting: 'from-slate-100 to-rose-50',
    darts: 'from-emerald-50 to-rose-50',
    badminton: 'from-emerald-50 to-teal-50',
    hoops: 'from-orange-50 to-amber-50',
    memory: 'from-blue-50 to-indigo-50',
    maths: 'from-sky-50 to-blue-50',
    spellbee: 'from-amber-50 to-yellow-50',
    wordle: 'from-emerald-50 to-stone-100',
  };

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${patternBg[gameId]} flex items-center justify-center border-b border-[#E4E2DC] ${className}`}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage: 'radial-gradient(#17171A 1px, transparent 1px)',
          backgroundSize: '18px 18px',
        }}
      />
      <GameEmblemSvg
        gameId={gameId}
        className="w-20 h-20 relative z-10 transition-transform duration-300 group-hover:scale-105"
      />
    </div>
  );
};

export const MemorySymbolSvg: React.FC<{
  symbolKey: string;
  color: string;
  className?: string;
}> = ({ symbolKey, color, className = 'w-9 h-9' }) => {
  const common = {
    viewBox: '0 0 48 48',
    className,
    fill: 'none',
    stroke: color,
    strokeWidth: 2.6,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  };

  switch (symbolKey) {
    case 'leaf':
      return (
        <svg {...common}>
          <path d="M10 38C10 20 22 10 38 10C38 26 28 38 10 38Z" fill={color} fillOpacity="0.16" />
          <path d="M10 38L30 18" />
        </svg>
      );
    case 'sun':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="9" fill={color} fillOpacity="0.2" />
          <path d="M24 6V10M24 38V42M6 24H10M38 24H42M11.3 11.3L14.1 14.1M33.9 33.9L36.7 36.7M36.7 11.3L33.9 14.1M14.1 33.9L11.3 36.7" />
        </svg>
      );
    case 'wave':
      return (
        <svg {...common}>
          <path d="M6 20C10 14 16 14 20 20C24 26 30 26 34 20C37 16 40 16 42 18" />
          <path d="M6 31C10 25 16 25 20 31C24 37 30 37 34 31C37 27 40 27 42 29" />
        </svg>
      );
    case 'flower':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="5" fill={color} fillOpacity="0.25" />
          <circle cx="24" cy="13" r="5" />
          <circle cx="24" cy="35" r="5" />
          <circle cx="13" cy="24" r="5" />
          <circle cx="35" cy="24" r="5" />
        </svg>
      );
    case 'mountain':
      return (
        <svg {...common}>
          <path d="M6 37L19 14L29 29L34 22L42 37H6Z" fill={color} fillOpacity="0.15" />
          <path d="M15 21L19 24L23 21" />
        </svg>
      );
    case 'acorn':
      return (
        <svg {...common}>
          <path d="M14 21C14 14 34 14 34 21H14Z" fill={color} fillOpacity="0.25" />
          <path d="M16 21V27C16 33 24 38 24 38C24 38 32 33 32 27V21" />
          <path d="M24 10V15" />
        </svg>
      );
    case 'feather':
      return (
        <svg {...common}>
          <path d="M36 10C22 12 12 24 12 38C26 38 36 26 36 10Z" fill={color} fillOpacity="0.15" />
          <path d="M10 40L32 16" />
        </svg>
      );
    case 'moon':
      return (
        <svg {...common}>
          <path d="M32 12A13 13 0 1 0 36 33A10 10 0 1 1 32 12Z" fill={color} fillOpacity="0.2" />
        </svg>
      );
    case 'pine':
      return (
        <svg {...common}>
          <path d="M24 8L13 23H20L11 34H37L28 23H35L24 8Z" fill={color} fillOpacity="0.18" />
          <path d="M24 34V41" />
        </svg>
      );
    case 'cloud':
      return (
        <svg {...common}>
          <path d="M14 33H35C38.5 33 41 30.2 41 27C41 23.8 38.5 21.2 35.4 21C34.2 15.8 29.6 12 24 12C17.8 12 12.8 16.8 12.5 23C9.4 23.5 7 26.2 7 29.3C7 31.5 10 33 14 33Z" fill={color} fillOpacity="0.16" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg {...common}>
          <path d="M24 16V34" />
          <path d="M24 21C16 10 8 15 10 23C11 27 18 26 24 25" fill={color} fillOpacity="0.18" />
          <path d="M24 21C32 10 40 15 38 23C37 27 30 26 24 25" fill={color} fillOpacity="0.18" />
          <path d="M24 26C17 28 13 35 17 37C20 38 23 34 24 30" />
          <path d="M24 26C31 28 35 35 31 37C28 38 25 34 24 30" />
        </svg>
      );
    case 'shell':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="14" fill={color} fillOpacity="0.14" />
          <path d="M24 24C24 20 28 19 30 22C32 26 28 31 23 31C17 31 14 25 16 19C18 13 26 11 32 15" />
        </svg>
      );
    case 'atom':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="3.5" fill={color} />
          <ellipse cx="24" cy="24" rx="16" ry="6.5" transform="rotate(35 24 24)" />
          <ellipse cx="24" cy="24" rx="16" ry="6.5" transform="rotate(-35 24 24)" />
        </svg>
      );
    case 'flask':
      return (
        <svg {...common}>
          <path d="M19 10H29M21 10V19L12 35C11 37 12.5 39 15 39H33C35.5 39 37 37 36 35L27 19V10" fill={color} fillOpacity="0.14" />
          <path d="M16 30H32" />
        </svg>
      );
    case 'rocket':
      return (
        <svg {...common}>
          <path d="M24 8C30 14 33 22 31 32H17C15 22 18 14 24 8Z" fill={color} fillOpacity="0.18" />
          <circle cx="24" cy="20" r="3" />
          <path d="M17 28L11 34V38L17 34M31 28L37 34V38L31 34M21 36L24 41L27 36" />
        </svg>
      );
    case 'planet':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="9" fill={color} fillOpacity="0.18" />
          <ellipse cx="24" cy="24" rx="18" ry="5.5" transform="rotate(-22 24 24)" />
        </svg>
      );
    case 'dna':
      return (
        <svg {...common}>
          <path d="M15 10C15 18 33 18 33 24C33 30 15 30 15 38" />
          <path d="M33 10C33 18 15 18 15 24C15 30 33 30 33 38" />
          <path d="M18 15H30M18 33H30" />
        </svg>
      );
    case 'magnet':
      return (
        <svg {...common}>
          <path d="M14 12V26A10 10 0 0 0 34 26V12" strokeWidth="5" />
          <path d="M11 16H17M31 16H37" stroke="#17171A" strokeWidth="2" />
        </svg>
      );
    case 'prism':
      return (
        <svg {...common}>
          <polygon points="24,10 38,36 10,36" fill={color} fillOpacity="0.16" />
          <path d="M6 26L18 22M30 22L42 18M31 25L42 26M32 28L42 33" />
        </svg>
      );
    case 'gear':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="6" />
          <circle cx="24" cy="24" r="12" strokeDasharray="4 4" />
        </svg>
      );
    case 'bolt':
      return (
        <svg {...common}>
          <polygon points="26,8 13,26 23,26 21,40 35,21 25,21" fill={color} fillOpacity="0.2" />
        </svg>
      );
    case 'microscope':
      return (
        <svg {...common}>
          <path d="M14 38H34M24 38V30M18 26L28 12L33 15L23 29Z" fill={color} fillOpacity="0.14" />
          <path d="M29 22C34 24 35 32 29 36" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="24" cy="24" r="14" />
          <polygon points="29,19 25,26 19,29 23,22" fill={color} fillOpacity="0.3" />
        </svg>
      );
    case 'satellite':
      return (
        <svg {...common}>
          <rect x="19" y="19" width="10" height="10" rx="2" fill={color} fillOpacity="0.2" />
          <rect x="8" y="14" width="8" height="12" rx="1" />
          <rect x="32" y="22" width="8" height="12" rx="1" />
          <path d="M16 21L19 22M29 26L32 27" />
        </svg>
      );
    case 'arch':
      return (
        <svg {...common}>
          <path d="M10 38V22A14 14 0 0 1 38 22V38H30V24A6 6 0 0 0 18 24V38H10Z" fill={color} fillOpacity="0.16" />
        </svg>
      );
    case 'tower':
      return (
        <svg {...common}>
          <path d="M24 7L19 38H29L24 7Z" fill={color} fillOpacity="0.16" />
          <path d="M14 38H34M20 26H28" />
        </svg>
      );
    case 'pyramid':
      return (
        <svg {...common}>
          <polygon points="24,10 40,36 8,36" fill={color} fillOpacity="0.18" />
          <path d="M24 10L29 36" />
        </svg>
      );
    case 'bridge':
      return (
        <svg {...common}>
          <path d="M7 30H41M15 16V36M33 16V36M7 28C11 20 14 18 15 16C19 26 29 26 33 16C34 18 37 20 41 28" />
        </svg>
      );
    case 'dome':
      return (
        <svg {...common}>
          <path d="M12 28A12 12 0 0 1 36 28H12Z" fill={color} fillOpacity="0.2" />
          <path d="M10 38H38M14 28V38M34 28V38M24 12V16" />
        </svg>
      );
    case 'lighthouse':
      return (
        <svg {...common}>
          <path d="M19 38L21 16H27L29 38H19Z" fill={color} fillOpacity="0.18" />
          <rect x="20" y="10" width="8" height="6" />
          <path d="M32 12L40 9M32 15L40 18M16 12L8 9" />
        </svg>
      );
    case 'temple':
      return (
        <svg {...common}>
          <polygon points="24,9 39,18 9,18" fill={color} fillOpacity="0.18" />
          <path d="M13 18V35M20 18V35M28 18V35M35 18V35M9 36H39" />
        </svg>
      );
    case 'castle':
      return (
        <svg {...common}>
          <path d="M12 38V16H17V21H21V14H27V21H31V16H36V38H12Z" fill={color} fillOpacity="0.16" />
          <path d="M21 38V30A3 3 0 0 1 27 30V38" />
        </svg>
      );
    case 'windmill':
      return (
        <svg {...common}>
          <path d="M18 38L21 20H27L30 38H18Z" fill={color} fillOpacity="0.16" />
          <path d="M14 10L34 30M34 10L14 30" />
          <circle cx="24" cy="20" r="2.5" fill={color} />
        </svg>
      );
    case 'pagoda':
      return (
        <svg {...common}>
          <path d="M11 20H37L32 15H16L11 20ZM9 29H39L34 24H14L9 29ZM15 38H33V29H15V38Z" fill={color} fillOpacity="0.16" />
          <path d="M24 9V15" />
        </svg>
      );
    case 'fountain':
      return (
        <svg {...common}>
          <path d="M12 32H36C36 36 31 38 24 38C17 38 12 36 12 32Z" fill={color} fillOpacity="0.2" />
          <path d="M24 32V16M24 16C20 12 15 15 16 21M24 16C28 12 33 15 32 21" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <path d="M20 38L21 15L24 9L27 15L28 38H20Z" fill={color} fillOpacity="0.18" />
          <path d="M14 38H34" />
        </svg>
      );
  }
};
