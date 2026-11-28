import React from 'react';

interface CognitoPlayLogoProps {
  className?: string;
  showWordmark?: boolean;
}

export const CognitoPlayLogo: React.FC<CognitoPlayLogoProps> = ({
  className = 'w-9 h-9',
  showWordmark = false,
}) => {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="cpBg" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6D28D9" />
          <stop offset="55%" stopColor="#4C1D95" />
          <stop offset="100%" stopColor="#3B0764" />
        </linearGradient>
        <linearGradient id="cpGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FDE047" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      {/* Rounded Squircle Badge */}
      <rect x="4" y="4" width="112" height="112" rx="28" fill="url(#cpBg)" />
      <circle cx="60" cy="60" r="42" fill="#FFFFFF" fillOpacity="0.06" />

      {/* Accent Stars & Action Marks */}
      <path d="M21 21L26 30L21 32L17 23L21 21Z" fill="#FACC15" />
      <path d="M29 17L33 27L28 29L25 19L29 17Z" fill="#FACC15" />
      <path d="M98 20L100 26L106 28L100 30L98 36L96 30L90 28L96 26L98 20Z" fill="#FACC15" />
      <path d="M22 86L23.5 90.5L28 92L23.5 93.5L22 98L20.5 93.5L16 92L20.5 90.5L22 86Z" fill="#FACC15" />
      <path d="M96 82L97.5 86.5L102 88L97.5 89.5L96 94L94.5 89.5L90 88L94.5 86.5L96 82Z" fill="#FACC15" />

      {/* Graduation Cap (Top Right) */}
      <g transform="translate(52 16) rotate(12)">
        <path
          d="M22 4L48 13L22 22L-4 13L22 4Z"
          fill="#2563EB"
          stroke="#1E1B4B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M8 18V28C8 32 36 32 36 28V18"
          fill="#1D4ED8"
          stroke="#1E1B4B"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path d="M36 15L42 29" stroke="#FACC15" strokeWidth="2.5" strokeLinecap="round" />
        <circle cx="42" cy="30" r="2.5" fill="#F59E0B" />
        <path d="M40 31L38 39H46L44 31Z" fill="#FACC15" />
      </g>

      {/* Game Controller (Center-Left) */}
      <g transform="translate(15 34) rotate(-8)">
        <path
          d="M14 14C14 8 20 5 28 6C34 7 40 7 46 6C54 5 60 8 60 14L65 32C67 38 61 44 55 41L47 36H27L19 41C13 44 7 38 9 32L14 14Z"
          fill="#F5F3FF"
          stroke="#1E1B4B"
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* D-Pad */}
        <path
          d="M21 15V27M15 21H27"
          stroke="#312E81"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        {/* 4 Colored Action Buttons */}
        <circle cx="49" cy="14" r="3" fill="#2563EB" />
        <circle cx="55" cy="20" r="3" fill="#EF4444" />
        <circle cx="43" cy="20" r="3" fill="#22C55E" />
        <circle cx="49" cy="26" r="3" fill="#FACC15" />
      </g>

      {/* Open Book (Bottom Center) */}
      <g transform="translate(26 76)">
        <path
          d="M34 10C26 4 12 4 4 8V28C12 24 26 24 34 30C42 24 56 24 64 28V8C56 4 42 4 34 10Z"
          fill="#FFFFFF"
          stroke="#1E1B4B"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path
          d="M2 27C11 22 25 22 34 29C43 22 57 22 66 27L64 32C55 27 42 27 34 33C26 27 13 27 4 32L2 27Z"
          fill="url(#cpGold)"
          stroke="#1E1B4B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M34 10V30" stroke="#4C1D95" strokeWidth="2" />
      </g>

      {showWordmark && (
        <g transform="translate(60 71)">
          <rect x="-50" y="-14" width="100" height="24" rx="8" fill="#1E1B4B" fillOpacity="0.92" />
          <text
            x="0"
            y="3"
            textAnchor="middle"
            fontFamily="Bricolage Grotesque, system-ui, sans-serif"
            fontWeight="800"
            fontSize="16"
            letterSpacing="-0.4"
          >
            <tspan fill="#FFFFFF">Cognito</tspan>
            <tspan fill="#FACC15">Play</tspan>
          </text>
        </g>
      )}
    </svg>
  );
};
