export type CricketShotType = 'pull' | 'straight' | 'drive';

export interface CricketTimingOutcome {
  runs: number;
  isWicket: boolean;
  label: string;
  quality: 'perfect' | 'good' | 'early_late' | 'miss';
}

/**
 * Evaluates batter timing error in seconds relative to optimal bat-ball contact window.
 * timingDelta = 0 is dead center; negative is early, positive is late.
 */
export function evaluateCricketTiming(
  timingDeltaSec: number,
  ballSpeedFactor = 1
): CricketTimingOutcome {
  const absDelta = Math.abs(timingDeltaSec);
  if (absDelta <= 0.055) {
    return {
      runs: 6,
      isWicket: false,
      label: 'MAXIMUM SIX!',
      quality: 'perfect',
    };
  }
  if (absDelta <= 0.115) {
    return {
      runs: 4,
      isWicket: false,
      label: 'CRACKING FOUR!',
      quality: 'good',
    };
  }
  if (absDelta <= 0.185) {
    return {
      runs: ballSpeedFactor > 1.1 ? 2 : 1,
      isWicket: false,
      label: ballSpeedFactor > 1.1 ? 'QUICK TWO' : 'SINGLE TAKEN',
      quality: 'early_late',
    };
  }
  if (absDelta <= 0.25) {
    return {
      runs: 0,
      isWicket: false,
      label: 'DOT BALL',
      quality: 'early_late',
    };
  }
  return {
    runs: 0,
    isWicket: true,
    label: 'CLEAN BOWLED!',
    quality: 'miss',
  };
}

export interface TargetHitResult {
  hit: boolean;
  bullseye: boolean;
  points: number;
}

export function evaluateTargetHit(
  clickX: number,
  clickY: number,
  targetX: number,
  targetY: number,
  radius: number,
  basePoints: number,
  combo: number
): TargetHitResult {
  const dx = clickX - targetX;
  const dy = clickY - targetY;
  const dist = Math.hypot(dx, dy);
  if (dist > radius) {
    return { hit: false, bullseye: false, points: 0 };
  }
  const bullseye = dist <= radius * 0.34;
  const mult = Math.min(4, 1 + Math.floor(combo / 3));
  const points = (bullseye ? basePoints * 2 : basePoints) * mult;
  return { hit: true, bullseye, points };
}

export interface ShuttleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * Advances shuttlecock physics by dt seconds with aerodynamic drag (feathered cork deceleration).
 */
export function stepShuttlePhysics(
  state: ShuttleState,
  dt: number,
  gravity = 560,
  dragCoeff = 1.65
): ShuttleState {
  const clampedDt = Math.min(dt, 0.05);
  const speed = Math.hypot(state.vx, state.vy);
  const dragScale = Math.max(0, 1 - dragCoeff * (speed / 900) * clampedDt);
  const vx = state.vx * dragScale;
  const vy = state.vy * dragScale + gravity * clampedDt;
  return {
    x: state.x + vx * clampedDt,
    y: state.y + vy * clampedDt,
    vx,
    vy,
  };
}

export interface BasketballState {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export function stepBasketballPhysics(
  state: BasketballState,
  dt: number,
  gravity = 920
): BasketballState {
  const clampedDt = Math.min(dt, 0.05);
  const vy = state.vy + gravity * clampedDt;
  return {
    x: state.x + state.vx * clampedDt,
    y: state.y + vy * clampedDt,
    vx: state.vx,
    vy,
  };
}

export interface DartHitResult {
  score: number;
  multiplier: 0 | 1 | 2 | 3;
  sector: number;
  label: string;
  isBull: boolean;
}

// Standard clockwise dartboard sector order starting from top (12 o'clock)
export const DARTBOARD_SECTORS = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

/**
 * Evaluates a dart impact in normalized board coordinates where radius 1.0 = outer double wire.
 * x right (+), y up (+).
 */
export function evaluateDartThrow(normX: number, normY: number): DartHitResult {
  const r = Math.hypot(normX, normY);
  if (r <= 0.055) {
    return { score: 50, multiplier: 2, sector: 25, label: 'BULLSEYE 50!', isBull: true };
  }
  if (r <= 0.125) {
    return { score: 25, multiplier: 1, sector: 25, label: 'OUTER BULL 25', isBull: true };
  }
  if (r > 1.0) {
    return { score: 0, multiplier: 0, sector: 0, label: 'OFF BOARD', isBull: false };
  }

  // Angle from 12 o'clock clockwise in [0, 2pi)
  let angle = Math.atan2(normX, normY);
  if (angle < 0) angle += Math.PI * 2;
  const slice = (Math.PI * 2) / 20;
  const idx = Math.floor(((angle + slice / 2) % (Math.PI * 2)) / slice);
  const sector = DARTBOARD_SECTORS[idx] ?? 20;

  if (r >= 0.57 && r <= 0.65) {
    return {
      score: sector * 3,
      multiplier: 3,
      sector,
      label: `TRIPLE ${sector}! (${sector * 3})`,
      isBull: false,
    };
  }
  if (r >= 0.91 && r <= 1.0) {
    return {
      score: sector * 2,
      multiplier: 2,
      sector,
      label: `DOUBLE ${sector}! (${sector * 2})`,
      isBull: false,
    };
  }
  return {
    score: sector,
    multiplier: 1,
    sector,
    label: `SINGLE ${sector}`,
    isBull: false,
  };
}

