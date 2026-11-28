export type MemoryGridPreset = '4x3' | '4x4' | '6x4';
export type MemoryTheme = 'nature' | 'science' | 'landmarks';

export interface MemorySymbol {
  key: string;
  label: string;
  color: string;
}

export interface MemoryCard {
  uid: string;
  symbolKey: string;
  label: string;
  color: string;
  matched: boolean;
}

const THEME_SYMBOLS: Record<MemoryTheme, MemorySymbol[]> = {
  nature: [
    { key: 'leaf', label: 'Oak Leaf', color: '#15803D' },
    { key: 'sun', label: 'Sunburst', color: '#D97706' },
    { key: 'wave', label: 'Ocean Wave', color: '#0284C7' },
    { key: 'flower', label: 'Lotus', color: '#DB2777' },
    { key: 'mountain', label: 'Alpine Peak', color: '#475569' },
    { key: 'acorn', label: 'Acorn', color: '#92400E' },
    { key: 'feather', label: 'Feather', color: '#0D9488' },
    { key: 'moon', label: 'Crescent', color: '#4F46E5' },
    { key: 'pine', label: 'Pine Tree', color: '#166534' },
    { key: 'cloud', label: 'Storm Cloud', color: '#0369A1' },
    { key: 'butterfly', label: 'Monarch', color: '#EA580C' },
    { key: 'shell', label: 'Nautilus', color: '#B45309' },
  ],
  science: [
    { key: 'atom', label: 'Atom', color: '#2563EB' },
    { key: 'flask', label: 'Beaker', color: '#0D9488' },
    { key: 'rocket', label: 'Rocket', color: '#E54826' },
    { key: 'planet', label: 'Saturn', color: '#7C3AED' },
    { key: 'dna', label: 'Helix', color: '#DB2777' },
    { key: 'magnet', label: 'Magnet', color: '#DC2626' },
    { key: 'prism', label: 'Prism', color: '#0284C7' },
    { key: 'gear', label: 'Cogwheel', color: '#475569' },
    { key: 'bolt', label: 'Voltage', color: '#D97706' },
    { key: 'microscope', label: 'Lens', color: '#059669' },
    { key: 'compass', label: 'Compass', color: '#B45309' },
    { key: 'satellite', label: 'Orbiter', color: '#4F46E5' },
  ],
  landmarks: [
    { key: 'arch', label: 'Archway', color: '#B45309' },
    { key: 'tower', label: 'Spire', color: '#475569' },
    { key: 'pyramid', label: 'Pyramid', color: '#D97706' },
    { key: 'bridge', label: 'Bridge', color: '#E54826' },
    { key: 'dome', label: 'Observatory', color: '#0284C7' },
    { key: 'lighthouse', label: 'Beacon', color: '#DC2626' },
    { key: 'temple', label: 'Colonnade', color: '#0D9488' },
    { key: 'castle', label: 'Citadel', color: '#7C3AED' },
    { key: 'windmill', label: 'Windmill', color: '#15803D' },
    { key: 'pagoda', label: 'Pagoda', color: '#EA580C' },
    { key: 'fountain', label: 'Plaza', color: '#2563EB' },
    { key: 'obelisk', label: 'Obelisk', color: '#334155' },
  ],
};

export function getPairCount(preset: MemoryGridPreset): number {
  if (preset === '4x3') return 6;
  if (preset === '4x4') return 8;
  return 12;
}

export function createMemoryDeck(
  preset: MemoryGridPreset,
  theme: MemoryTheme,
  rng: () => number = Math.random
): MemoryCard[] {
  const pairCount = getPairCount(preset);
  const symbols = THEME_SYMBOLS[theme].slice(0, pairCount);
  const deck: MemoryCard[] = [];

  for (const sym of symbols) {
    deck.push({
      uid: `${sym.key}-a`,
      symbolKey: sym.key,
      label: sym.label,
      color: sym.color,
      matched: false,
    });
    deck.push({
      uid: `${sym.key}-b`,
      symbolKey: sym.key,
      label: sym.label,
      color: sym.color,
      matched: false,
    });
  }

  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function calculateMemoryScore(
  pairCount: number,
  moves: number,
  elapsedSeconds: number
): number {
  const efficiencyBonus = Math.max(0, (pairCount * 2 - moves) * 25);
  const speedBonus = Math.max(0, 300 - elapsedSeconds * 3);
  return pairCount * 100 + efficiencyBonus + speedBonus;
}
