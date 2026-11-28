import type {
  CoinSide,
  CricketMatchLiveState,
  MultiplayerSettings,
  SportId,
} from '../types/game.ts';

export const DEFAULT_MULTIPLAYER_SETTINGS: MultiplayerSettings = {
  cricketOvers: 2,
  cricketWickets: 3,
  cricketSpeed: 'pro',
  cricketTossEnabled: true,
  shootingSeconds: 45,
  shootingDifficulty: 'standard',
  dartsCount: 9,
  dartsSway: 'medium',
  badmintonWinPoints: 7,
  badmintonSpeed: 'standard',
  hoopsSeconds: 60,
  hoopsMovingRim: false,
  footballSeconds: 90,
  footballWeather: 'night',
  footballAiLevel: 'standard',
};

export function sanitizeDisplayName(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9 ._-]/g, '').slice(0, 20);
  return cleaned.length > 0 ? cleaned : fallback;
}

export function sanitizeRoomCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
}

const VALID_OVERS = new Set([1, 2, 3, 5]);
const VALID_WICKETS = new Set([2, 3, 5, 10]);
const VALID_CRICKET_SPEEDS = new Set(['casual', 'pro', 'blitz']);
const VALID_SHOOTING_SEC = new Set([30, 45, 60]);
const VALID_SHOOTING_DIFF = new Set(['standard', 'fast', 'pro']);
const VALID_DARTS_COUNT = new Set([6, 9, 12]);
const VALID_DARTS_SWAY = new Set(['low', 'medium', 'pro']);
const VALID_BADMINTON_PTS = new Set([5, 7, 11]);
const VALID_BADMINTON_SPD = new Set(['standard', 'fast', 'pro']);
const VALID_HOOPS_SEC = new Set([45, 60, 90]);
const VALID_FOOTBALL_SEC = new Set([60, 90, 120]);
const VALID_FOOTBALL_WEATHER = new Set(['clear', 'night', 'rain', 'snow']);
const VALID_FOOTBALL_AI = new Set(['standard', 'pro']);

export function sanitizeMultiplayerSettings(
  raw: Partial<MultiplayerSettings> | undefined | null
): MultiplayerSettings {
  const base = { ...DEFAULT_MULTIPLAYER_SETTINGS };
  if (!raw || typeof raw !== 'object') return base;

  if (typeof raw.cricketOvers === 'number' && VALID_OVERS.has(raw.cricketOvers)) {
    base.cricketOvers = raw.cricketOvers as MultiplayerSettings['cricketOvers'];
  }
  if (typeof raw.cricketWickets === 'number' && VALID_WICKETS.has(raw.cricketWickets)) {
    base.cricketWickets = raw.cricketWickets as MultiplayerSettings['cricketWickets'];
  }
  if (typeof raw.cricketSpeed === 'string' && VALID_CRICKET_SPEEDS.has(raw.cricketSpeed)) {
    base.cricketSpeed = raw.cricketSpeed as MultiplayerSettings['cricketSpeed'];
  }
  if (typeof raw.cricketTossEnabled === 'boolean') {
    base.cricketTossEnabled = raw.cricketTossEnabled;
  }
  if (typeof raw.shootingSeconds === 'number' && VALID_SHOOTING_SEC.has(raw.shootingSeconds)) {
    base.shootingSeconds = raw.shootingSeconds as MultiplayerSettings['shootingSeconds'];
  }
  if (typeof raw.shootingDifficulty === 'string' && VALID_SHOOTING_DIFF.has(raw.shootingDifficulty)) {
    base.shootingDifficulty = raw.shootingDifficulty as MultiplayerSettings['shootingDifficulty'];
  }
  if (typeof raw.dartsCount === 'number' && VALID_DARTS_COUNT.has(raw.dartsCount)) {
    base.dartsCount = raw.dartsCount as MultiplayerSettings['dartsCount'];
  }
  if (typeof raw.dartsSway === 'string' && VALID_DARTS_SWAY.has(raw.dartsSway)) {
    base.dartsSway = raw.dartsSway as MultiplayerSettings['dartsSway'];
  }
  if (
    typeof raw.badmintonWinPoints === 'number' &&
    VALID_BADMINTON_PTS.has(raw.badmintonWinPoints)
  ) {
    base.badmintonWinPoints = raw.badmintonWinPoints as MultiplayerSettings['badmintonWinPoints'];
  }
  if (typeof raw.badmintonSpeed === 'string' && VALID_BADMINTON_SPD.has(raw.badmintonSpeed)) {
    base.badmintonSpeed = raw.badmintonSpeed as MultiplayerSettings['badmintonSpeed'];
  }
  if (typeof raw.hoopsSeconds === 'number' && VALID_HOOPS_SEC.has(raw.hoopsSeconds)) {
    base.hoopsSeconds = raw.hoopsSeconds as MultiplayerSettings['hoopsSeconds'];
  }
  if (typeof raw.hoopsMovingRim === 'boolean') {
    base.hoopsMovingRim = raw.hoopsMovingRim;
  }
  if (typeof raw.footballSeconds === 'number' && VALID_FOOTBALL_SEC.has(raw.footballSeconds)) {
    base.footballSeconds = raw.footballSeconds as MultiplayerSettings['footballSeconds'];
  }
  if (typeof raw.footballWeather === 'string' && VALID_FOOTBALL_WEATHER.has(raw.footballWeather)) {
    base.footballWeather = raw.footballWeather as MultiplayerSettings['footballWeather'];
  }
  if (typeof raw.footballAiLevel === 'string' && VALID_FOOTBALL_AI.has(raw.footballAiLevel)) {
    base.footballAiLevel = raw.footballAiLevel as MultiplayerSettings['footballAiLevel'];
  }
  return base;
}

export function formatOversDisplay(balls: number): string {
  const completedOvers = Math.floor(balls / 6);
  const remBalls = balls % 6;
  return `${completedOvers}.${remBalls}`;
}

export function createInitialCricketLiveState(
  settings: MultiplayerSettings
): CricketMatchLiveState {
  const totalBalls = settings.cricketOvers * 6;
  if (!settings.cricketTossEnabled) {
    return {
      phase: 'innings1',
      tossCaller: 'host',
      firstBatter: 'host',
      battingRole: 'host',
      innings: 1,
      totalBalls,
      maxWickets: settings.cricketWickets,
      innings1Runs: 0,
      innings1Wickets: 0,
      innings1Balls: 0,
      targetRuns: null,
      runs: 0,
      wickets: 0,
      balls: 0,
      ballLog: [],
      lastEventText: `Innings 1 · ${settings.cricketOvers} Over${settings.cricketOvers > 1 ? 's' : ''} Match Ready!`,
      winnerRole: null,
    };
  }
  return {
    phase: 'toss_call',
    tossCaller: 'guest',
    battingRole: 'host',
    innings: 1,
    totalBalls,
    maxWickets: settings.cricketWickets,
    innings1Runs: 0,
    innings1Wickets: 0,
    innings1Balls: 0,
    targetRuns: null,
    runs: 0,
    wickets: 0,
    balls: 0,
    ballLog: [],
    lastEventText: 'Coin Toss: Call Heads or Tails!',
    winnerRole: null,
  };
}

export function resolveCricketCoinToss(
  state: CricketMatchLiveState,
  call: CoinSide,
  rng: () => number = Math.random
): CricketMatchLiveState {
  if (state.phase !== 'toss_call') return state;
  const tossResult: CoinSide = rng() < 0.5 ? 'heads' : 'tails';
  const callerWon = call === tossResult;
  const tossWinner: 'host' | 'guest' = callerWon
    ? state.tossCaller
    : state.tossCaller === 'host'
      ? 'guest'
      : 'host';

  return {
    ...state,
    phase: 'toss_choice',
    tossCall: call,
    tossResult,
    tossWinner,
    lastEventText: `Coin landed ${tossResult.toUpperCase()}! Toss winner elects Bat or Bowl.`,
  };
}

export function applyCricketTossChoice(
  state: CricketMatchLiveState,
  chooser: 'host' | 'guest',
  choice: 'bat' | 'bowl'
): CricketMatchLiveState {
  if (state.phase !== 'toss_choice' || state.tossWinner !== chooser) return state;
  const firstBatter: 'host' | 'guest' =
    choice === 'bat' ? chooser : chooser === 'host' ? 'guest' : 'host';
  return {
    ...state,
    phase: 'innings1',
    firstBatter,
    battingRole: firstBatter,
    innings: 1,
    runs: 0,
    wickets: 0,
    balls: 0,
    ballLog: [],
    lastEventText: `Elected to ${choice === 'bat' ? 'Bat' : 'Bowl'} first! Innings 1 underway.`,
  };
}

export function applyCricketBallOutcome(
  state: CricketMatchLiveState,
  runsScored: number,
  isWicket: boolean,
  callout: string
): CricketMatchLiveState {
  if (state.phase !== 'innings1' && state.phase !== 'innings2') return state;

  const nextRuns = state.runs + (isWicket ? 0 : runsScored);
  const nextWickets = state.wickets + (isWicket ? 1 : 0);
  const nextBalls = state.balls + 1;
  const logToken = isWicket ? 'W' : runsScored === 0 ? '·' : String(runsScored);
  const nextLog = [...state.ballLog.slice(-11), logToken];

  if (state.innings === 1) {
    const inningsOver = nextWickets >= state.maxWickets || nextBalls >= state.totalBalls;
    if (!inningsOver) {
      return {
        ...state,
        runs: nextRuns,
        wickets: nextWickets,
        balls: nextBalls,
        ballLog: nextLog,
        lastEventText: callout,
      };
    }

    return {
      ...state,
      phase: 'innings_break',
      innings1Runs: nextRuns,
      innings1Wickets: nextWickets,
      innings1Balls: nextBalls,
      targetRuns: nextRuns + 1,
      runs: nextRuns,
      wickets: nextWickets,
      balls: nextBalls,
      ballLog: nextLog,
      lastEventText: `Innings 1 Complete: ${nextRuns}/${nextWickets}. Target set: ${nextRuns + 1}!`,
    };
  }

  // Innings 2
  const target = state.targetRuns ?? state.innings1Runs + 1;
  const chased = nextRuns >= target;
  const inningsEnded = chased || nextWickets >= state.maxWickets || nextBalls >= state.totalBalls;

  if (!inningsEnded) {
    return {
      ...state,
      runs: nextRuns,
      wickets: nextWickets,
      balls: nextBalls,
      ballLog: nextLog,
      lastEventText: callout,
    };
  }

  const battingSide = state.battingRole;
  const bowlingSide: 'host' | 'guest' = battingSide === 'host' ? 'guest' : 'host';
  let winnerRole: 'host' | 'guest' | 'tie';
  let finalMsg: string;

  if (chased) {
    winnerRole = battingSide;
    finalMsg = `Target chased! Won by ${Math.max(1, state.maxWickets - nextWickets)} wickets!`;
  } else if (nextRuns === state.innings1Runs) {
    winnerRole = 'tie';
    finalMsg = `Match Tied at ${nextRuns} runs apiece!`;
  } else {
    winnerRole = bowlingSide;
    finalMsg = `Defended! Won by ${state.innings1Runs - nextRuns} runs!`;
  }

  return {
    ...state,
    phase: 'complete',
    runs: nextRuns,
    wickets: nextWickets,
    balls: nextBalls,
    ballLog: nextLog,
    winnerRole,
    lastEventText: finalMsg,
  };
}

export function advanceFromInningsBreak(state: CricketMatchLiveState): CricketMatchLiveState {
  if (state.phase !== 'innings_break') return state;
  const secondBatter: 'host' | 'guest' = state.battingRole === 'host' ? 'guest' : 'host';
  return {
    ...state,
    phase: 'innings2',
    innings: 2,
    battingRole: secondBatter,
    runs: 0,
    wickets: 0,
    balls: 0,
    ballLog: [],
    lastEventText: `Innings 2: Chase ${state.targetRuns} runs in ${state.totalBalls} balls!`,
  };
}

export function isValidSportId(raw: unknown): raw is SportId {
  return (
    raw === 'cricket' ||
    raw === 'football' ||
    raw === 'shooting' ||
    raw === 'darts' ||
    raw === 'badminton' ||
    raw === 'hoops'
  );
}
