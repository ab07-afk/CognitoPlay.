import type { MathDifficulty } from './mathLogic';
import type { MemoryGridPreset, MemoryTheme } from './memoryLogic';

export const ARCADE_MAX_LEVEL = 200;

export function clampArcadeLevel(level: number): number {
  return Math.max(1, Math.min(ARCADE_MAX_LEVEL, Math.floor(level)));
}

export interface CricketLevelConfig {
  level: number;
  tierName: string;
  targetRuns: number;
  totalBalls: number;
  maxWickets: number;
  speedScale: number;
  swingMax: number;
}

export function getCricketLevelConfig(rawLevel: number): CricketLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const totalBalls = level <= 40 ? 12 : level <= 120 ? 15 : 18;
  const targetRuns = Math.round(12 + progress * 54);
  const maxWickets = level <= 50 ? 5 : level <= 130 ? 4 : 3;
  const speedScale = Number((0.85 + progress * 0.72).toFixed(2));
  const swingMax = Math.round(18 + progress * 44);
  const tierName =
    level <= 40
      ? 'Clubhouse'
      : level <= 80
        ? 'County'
        : level <= 120
          ? 'Premier'
          : level <= 160
            ? 'International'
            : 'World Final';

  return {
    level,
    tierName,
    targetRuns,
    totalBalls,
    maxWickets,
    speedScale,
    swingMax,
  };
}

export interface ShootingLevelConfig {
  level: number;
  tierName: string;
  goalScore: number;
  roundSeconds: number;
  maxTargets: number;
  speedScale: number;
  radiusScale: number;
  spawnInterval: number;
}

export function getShootingLevelConfig(rawLevel: number): ShootingLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const goalScore = Math.round(200 + progress * 2200);
  const maxTargets = level <= 30 ? 3 : level <= 90 ? 4 : level <= 150 ? 5 : 6;
  const speedScale = Number((0.8 + progress * 1.1).toFixed(2));
  const radiusScale = Number((1.12 - progress * 0.36).toFixed(2));
  const spawnInterval = Number((0.88 - progress * 0.48).toFixed(2));
  const tierName =
    level <= 40
      ? 'Cadet Range'
      : level <= 80
        ? 'Field Marksman'
        : level <= 120
          ? 'Clay Open'
          : level <= 160
            ? 'Pro Circuit'
            : 'Olympic Gold';

  return {
    level,
    tierName,
    goalScore,
    roundSeconds: 45,
    maxTargets,
    speedScale,
    radiusScale,
    spawnInterval,
  };
}

export interface BadmintonLevelConfig {
  level: number;
  tierName: string;
  winPoints: number;
  aiSpeed: number;
  smashChance: number;
  shuttleSpeedScale: number;
}

export function getBadmintonLevelConfig(rawLevel: number): BadmintonLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const winPoints = level <= 25 ? 5 : level <= 110 ? 7 : 9;
  const aiSpeed = Math.round(185 + progress * 225);
  const smashChance = Number((0.14 + progress * 0.48).toFixed(2));
  const shuttleSpeedScale = Number((0.9 + progress * 0.42).toFixed(2));
  const tierName =
    level <= 40
      ? 'Local Court'
      : level <= 80
        ? 'City Ladder'
        : level <= 120
          ? 'Regional Cup'
          : level <= 160
            ? 'Super Series'
            : 'Grand Finals';

  return {
    level,
    tierName,
    winPoints,
    aiSpeed,
    smashChance,
    shuttleSpeedScale,
  };
}

export interface HoopsLevelConfig {
  level: number;
  tierName: string;
  goalPoints: number;
  clockSeconds: number;
  hoopMoveSpeed: number;
  rimWidthScale: number;
}

export function getHoopsLevelConfig(rawLevel: number): HoopsLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const goalPoints = Math.round(6 + progress * 30);
  const hoopMoveSpeed = level <= 4 ? 0 : Math.round(20 + progress * 105);
  const rimWidthScale = Number((1.14 - progress * 0.3).toFixed(2));
  const tierName =
    level <= 40
      ? 'Street Warmup'
      : level <= 80
        ? 'Arcade Run'
        : level <= 120
          ? 'Shot Clock Pro'
          : level <= 160
            ? 'All-Star'
            : 'Championship';

  return {
    level,
    tierName,
    goalPoints,
    clockSeconds: 60,
    hoopMoveSpeed,
    rimWidthScale,
  };
}

export interface DartsLevelConfig {
  level: number;
  tierName: string;
  targetScore: number;
  dartCount: number;
  swaySpeed: number;
  swayAmp: number;
  windDrift: number;
}

export function getDartsLevelConfig(rawLevel: number): DartsLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const dartCount = level <= 60 ? 9 : 12;
  const targetScore = Math.round(140 + progress * 340);
  const swaySpeed = Number((1.4 + progress * 2.2).toFixed(2));
  const swayAmp = Number((0.18 + progress * 0.42).toFixed(2));
  const windDrift = Number((progress * 0.14).toFixed(2));
  const tierName =
    level <= 40
      ? 'Club Oche'
      : level <= 80
        ? 'County Open'
        : level <= 120
          ? 'Grand Slam'
          : level <= 160
            ? 'Premier League'
            : 'World Championship';

  return {
    level,
    tierName,
    targetScore,
    dartCount,
    swaySpeed,
    swayAmp,
    windDrift,
  };
}

export interface FootballLevelConfig {
  level: number;
  tierName: string;
  matchSeconds: number;
  aiSpeedScale: number;
  keeperReflex: number;
  goalTarget: number;
  weather: 'clear' | 'night' | 'rain' | 'snow';
}

export function getFootballLevelConfig(rawLevel: number): FootballLevelConfig {
  const level = clampArcadeLevel(rawLevel);
  const progress = (level - 1) / (ARCADE_MAX_LEVEL - 1);
  const matchSeconds = level <= 40 ? 75 : 90;
  const aiSpeedScale = Number((0.78 + progress * 0.56).toFixed(2));
  const keeperReflex = Number((0.76 + progress * 0.52).toFixed(2));
  const goalTarget = level <= 35 ? 1 : level <= 110 ? 2 : 3;
  const weathers: Array<'clear' | 'night' | 'rain' | 'snow'> = ['clear', 'night', 'rain', 'snow'];
  const weather = weathers[Math.floor((level - 1) / 3) % weathers.length];
  const tierName =
    level <= 40
      ? 'Academy Pitch'
      : level <= 80
        ? 'Division Two'
        : level <= 120
          ? 'Premier League'
          : level <= 160
            ? 'Continental Cup'
            : 'World Champions';

  return {
    level,
    tierName,
    matchSeconds,
    aiSpeedScale,
    keeperReflex,
    goalTarget,
    weather,
  };
}

export interface MemoryLevelConfig {
  level: number;
  preset: MemoryGridPreset;
  theme: MemoryTheme;
  parMoves: number;
}

export function getMemoryLevelConfig(rawLevel: number): MemoryLevelConfig {
  const level = Math.max(1, Math.floor(rawLevel));
  const themes: MemoryTheme[] = ['nature', 'science', 'landmarks'];
  const theme = themes[(level - 1) % themes.length];
  const preset: MemoryGridPreset =
    level <= 2 ? '4x3' : level <= 6 ? '4x4' : '6x4';
  const pairs = preset === '4x3' ? 6 : preset === '4x4' ? 8 : 12;
  const parMoves = Math.max(pairs + 2, Math.round(pairs * 2 - Math.min(6, level * 0.2)));
  return {
    level,
    preset,
    theme,
    parMoves,
  };
}

export interface MathLevelConfig {
  level: number;
  difficulty: MathDifficulty;
  targetCorrect: number;
  operandScale: number;
}

export function getMathLevelConfig(rawLevel: number): MathLevelConfig {
  const level = Math.max(1, Math.floor(rawLevel));
  const difficulty: MathDifficulty =
    level <= 3 ? 'junior' : level <= 8 ? 'varsity' : 'master';
  const targetCorrect = Math.min(25, 5 + Math.floor((level - 1) * 0.6));
  const operandScale = 1 + Math.floor((level - 1) / 4) * 0.25;
  return {
    level,
    difficulty,
    targetCorrect,
    operandScale,
  };
}
