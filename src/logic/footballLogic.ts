import { FOOTBALL_TEAMS } from '../data/sportsTeams';
import type { AuctionLogEntry, HammerStage, PlayerProfile } from '../types/game';

export type FootballMode =
  | 'quick'
  | 'career'
  | 'ultimate'
  | 'tournament'
  | 'training'
  | 'multiplayer';

export type FootballWeather = 'clear' | 'night' | 'rain' | 'snow';
export type FootballStadium = 'ama_arena' | 'continental_bowl' | 'alpine_park';

export const PITCH_HALF_LENGTH = 24;
export const PITCH_HALF_WIDTH = 15;
export const GOAL_HALF_WIDTH = 3.2;
export const GOAL_HEIGHT = 2.45;
export const GOAL_DEPTH = 1.9;
export const BALL_RADIUS = 0.24;

export interface FootballBallState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  spinY: number;
}

export interface BallStepOutcome {
  scoredBy: 'home' | 'away' | null;
  hitWoodwork: boolean;
  bouncedOut: boolean;
}

export function stepFootballBall(
  ball: FootballBallState,
  dt: number,
  weather: FootballWeather
): BallStepOutcome {
  let scoredBy: 'home' | 'away' | null = null;
  let hitWoodwork = false;
  let bouncedOut = false;

  // Magnus curl from spin
  if (Math.abs(ball.spinY) > 0.01) {
    const speedXZ = Math.hypot(ball.vx, ball.vz);
    if (speedXZ > 1.2) {
      const perpX = -ball.vz / speedXZ;
      const perpZ = ball.vx / speedXZ;
      ball.vx += perpX * ball.spinY * 4.5 * dt;
      ball.vz += perpZ * ball.spinY * 4.5 * dt;
    }
    ball.spinY *= Math.exp(-1.4 * dt);
  }

  // Gravity & air drag
  ball.vy -= 18.5 * dt;
  const airDrag = Math.exp(-0.24 * dt);
  ball.vx *= airDrag;
  ball.vz *= airDrag;

  ball.x += ball.vx * dt;
  ball.y += ball.vy * dt;
  ball.z += ball.vz * dt;

  // Ground collision & weather-aware turf friction
  if (ball.y <= BALL_RADIUS) {
    ball.y = BALL_RADIUS;
    if (ball.vy < -1.8) {
      ball.vy = -ball.vy * (weather === 'snow' ? 0.42 : 0.56);
    } else {
      ball.vy = 0;
    }
    const groundDragRate = weather === 'rain' ? 1.15 : weather === 'snow' ? 2.45 : 1.75;
    const damp = Math.exp(-groundDragRate * dt);
    ball.vx *= damp;
    ball.vz *= damp;
  }

  // Goalposts & Crossbar clang detection near +/- PITCH_HALF_LENGTH
  for (const sideSign of [-1, 1] as const) {
    const goalX = sideSign * PITCH_HALF_LENGTH;
    if (Math.abs(ball.x - goalX) < BALL_RADIUS + 0.16 && ball.y < GOAL_HEIGHT + BALL_RADIUS + 0.14) {
      // Two posts at z = +/- GOAL_HALF_WIDTH
      for (const postSign of [-1, 1] as const) {
        const pz = postSign * GOAL_HALF_WIDTH;
        const dx = ball.x - goalX;
        const dz = ball.z - pz;
        const dist = Math.hypot(dx, dz);
        const minR = BALL_RADIUS + 0.1;
        if (dist < minR && dist > 0.0001) {
          const nx = dx / dist;
          const nz = dz / dist;
          ball.x = goalX + nx * minR;
          ball.z = pz + nz * minR;
          const dot = ball.vx * nx + ball.vz * nz;
          if (dot < 0) {
            ball.vx = (ball.vx - 1.8 * dot * nx) * 0.72;
            ball.vz = (ball.vz - 1.8 * dot * nz) * 0.72;
            hitWoodwork = true;
          }
        }
      }

      // Crossbar at y = GOAL_HEIGHT
      if (Math.abs(ball.z) <= GOAL_HALF_WIDTH + BALL_RADIUS) {
        const dy = ball.y - GOAL_HEIGHT;
        const dx = ball.x - goalX;
        const distBar = Math.hypot(dx, dy);
        if (distBar < BALL_RADIUS + 0.09 && distBar > 0.0001) {
          const nx = dx / distBar;
          const ny = dy / distBar;
          ball.x = goalX + nx * (BALL_RADIUS + 0.1);
          ball.y = GOAL_HEIGHT + ny * (BALL_RADIUS + 0.1);
          const dot = ball.vx * nx + ball.vy * ny;
          if (dot < 0) {
            ball.vx = (ball.vx - 1.8 * dot * nx) * 0.72;
            ball.vy = (ball.vy - 1.8 * dot * ny) * 0.72;
            hitWoodwork = true;
          }
        }
      }
    }
  }

  // Goal scoring check (Inside mouth of net)
  if (Math.abs(ball.z) < GOAL_HALF_WIDTH - 0.12 && ball.y < GOAL_HEIGHT - 0.08) {
    if (ball.x > PITCH_HALF_LENGTH + BALL_RADIUS * 0.65) {
      scoredBy = 'home';
      // Net catches ball cleanly
      ball.x = Math.min(ball.x, PITCH_HALF_LENGTH + GOAL_DEPTH - BALL_RADIUS);
      ball.vx *= 0.25;
      ball.vz *= 0.35;
      return { scoredBy, hitWoodwork, bouncedOut };
    }
    if (ball.x < -PITCH_HALF_LENGTH - BALL_RADIUS * 0.65) {
      scoredBy = 'away';
      ball.x = Math.max(ball.x, -PITCH_HALF_LENGTH - GOAL_DEPTH + BALL_RADIUS);
      ball.vx *= 0.25;
      ball.vz *= 0.35;
      return { scoredBy, hitWoodwork, bouncedOut };
    }
  }

  // Keep ball in active arena bounds (fast arcade-realistic rebound off ad-boards/endlines)
  if (ball.z > PITCH_HALF_WIDTH - BALL_RADIUS) {
    ball.z = PITCH_HALF_WIDTH - BALL_RADIUS;
    ball.vz = -Math.abs(ball.vz) * 0.68;
    bouncedOut = true;
  } else if (ball.z < -PITCH_HALF_WIDTH + BALL_RADIUS) {
    ball.z = -PITCH_HALF_WIDTH + BALL_RADIUS;
    ball.vz = Math.abs(ball.vz) * 0.68;
    bouncedOut = true;
  }

  if (Math.abs(ball.z) >= GOAL_HALF_WIDTH || ball.y >= GOAL_HEIGHT) {
    if (ball.x > PITCH_HALF_LENGTH - BALL_RADIUS) {
      ball.x = PITCH_HALF_LENGTH - BALL_RADIUS;
      ball.vx = -Math.abs(ball.vx) * 0.62;
      bouncedOut = true;
    } else if (ball.x < -PITCH_HALF_LENGTH + BALL_RADIUS) {
      ball.x = -PITCH_HALF_LENGTH + BALL_RADIUS;
      ball.vx = Math.abs(ball.vx) * 0.62;
      bouncedOut = true;
    }
  }

  return { scoredBy, hitWoodwork, bouncedOut };
}

export interface SimpleVec2 {
  x: number;
  z: number;
}

export function findBestPassTargetIndex(
  carrier: SimpleVec2,
  dirX: number,
  dirZ: number,
  candidates: Array<{ index: number; x: number; z: number; isGk?: boolean }>
): number | null {
  const dirLen = Math.hypot(dirX, dirZ) || 1;
  const nx = dirX / dirLen;
  const nz = dirZ / dirLen;

  let bestIdx: number | null = null;
  let bestScore = -Infinity;

  for (const c of candidates) {
    const dx = c.x - carrier.x;
    const dz = c.z - carrier.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 1.2) continue;
    const dot = (dx / dist) * nx + (dz / dist) * nz;
    const distBonus = 1 - Math.min(1, dist / 34);
    const gkPenalty = c.isGk ? -0.45 : 0;
    const score = dot * 2.2 + distBonus * 0.75 + gkPenalty;
    if (score > bestScore) {
      bestScore = score;
      bestIdx = c.index;
    }
  }
  return bestIdx;
}

// ---------------------------------------------------------------------------
// Football Career, Ultimate Squad, Coins, XP & Daily Challenges Persistence
// ---------------------------------------------------------------------------
export interface FootballDailyChallenge {
  id: string;
  title: string;
  kind: 'goals' | 'wins' | 'passes' | 'tackles';
  target: number;
  progress: number;
  rewardCoins: number;
  rewardXp: number;
  claimed: boolean;
}

export interface FootballCareerSave {
  coins: number;
  xp: number;
  managerLevel: number;
  clubId: string;
  matchday: number;
  careerWins: number;
  careerDraws: number;
  careerLosses: number;
  careerPoints: number;
  trophies: number;
  ownedPlayerIds: string[];
  lineupPlayerIds: string[];
  playerBoosts: Record<string, number>; // +0 .. +6 OVR upgrades
  challengesDate: string;
  dailyChallenges: FootballDailyChallenge[];
}

export function getTodayDateStamp(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export function createDailyChallenges(dateStamp = getTodayDateStamp()): FootballDailyChallenge[] {
  return [
    {
      id: `${dateStamp}_goals`,
      title: 'Clinical Striker: Score 3 goals',
      kind: 'goals',
      target: 3,
      progress: 0,
      rewardCoins: 250,
      rewardXp: 150,
      claimed: false,
    },
    {
      id: `${dateStamp}_passes`,
      title: 'Tiki-Taka Engine: Complete 6 passes',
      kind: 'passes',
      target: 6,
      progress: 0,
      rewardCoins: 180,
      rewardXp: 120,
      claimed: false,
    },
    {
      id: `${dateStamp}_wins`,
      title: 'Matchday Victor: Win 1 full match',
      kind: 'wins',
      target: 1,
      progress: 0,
      rewardCoins: 350,
      rewardXp: 240,
      claimed: false,
    },
  ];
}

export function getAllFootballPlayers(): PlayerProfile[] {
  return FOOTBALL_TEAMS.flatMap((t) => t.players);
}

export function findFootballPlayerById(id: string): PlayerProfile | undefined {
  for (const t of FOOTBALL_TEAMS) {
    const found = t.players.find((p) => p.id === id);
    if (found) return found;
  }
  return undefined;
}

export function createDefaultFootballSave(clubId = 'fc_rma'): FootballCareerSave {
  const club = FOOTBALL_TEAMS.find((t) => t.id === clubId) ?? FOOTBALL_TEAMS[0];
  const initialIds = club.players.map((p) => p.id);
  const dateStamp = getTodayDateStamp();
  return {
    coins: 1200,
    xp: 0,
    managerLevel: 1,
    clubId: club.id,
    matchday: 1,
    careerWins: 0,
    careerDraws: 0,
    careerLosses: 0,
    careerPoints: 0,
    trophies: 0,
    ownedPlayerIds: initialIds,
    lineupPlayerIds: initialIds.slice(0, 5),
    playerBoosts: {},
    challengesDate: dateStamp,
    dailyChallenges: createDailyChallenges(dateStamp),
  };
}

export function refreshDailyChallengesIfNeeded(
  save: FootballCareerSave,
  today = getTodayDateStamp()
): FootballCareerSave {
  if (save.challengesDate === today && save.dailyChallenges.length === 3) {
    return save;
  }
  return {
    ...save,
    challengesDate: today,
    dailyChallenges: createDailyChallenges(today),
  };
}

export function computeFootballPlayerRating(player: PlayerProfile, save: FootballCareerSave): number {
  const boost = save.playerBoosts[player.id] ?? 0;
  return Math.min(99, player.rating + boost);
}

export function computeSquadOverall(players: PlayerProfile[], save: FootballCareerSave): number {
  if (players.length === 0) return 85;
  const sum = players.reduce((acc, p) => acc + computeFootballPlayerRating(p, save), 0);
  return Math.round(sum / players.length);
}

export function applyFootballMatchRewards(
  rawSave: FootballCareerSave,
  opts: {
    mode: FootballMode;
    goalsFor: number;
    goalsAgainst: number;
    passesCompleted: number;
    tacklesWon: number;
  }
): {
  save: FootballCareerSave;
  earnedCoins: number;
  earnedXp: number;
  outcome: 'win' | 'draw' | 'loss';
} {
  const save = refreshDailyChallengesIfNeeded(rawSave);
  const outcome: 'win' | 'draw' | 'loss' =
    opts.goalsFor > opts.goalsAgainst
      ? 'win'
      : opts.goalsFor === opts.goalsAgainst
        ? 'draw'
        : 'loss';

  const modeBonus =
    opts.mode === 'tournament'
      ? 140
      : opts.mode === 'career'
        ? 110
        : opts.mode === 'multiplayer'
          ? 160
          : opts.mode === 'training'
            ? 45
            : 80;
  const earnedCoins = Math.max(
    40,
    modeBonus +
      (outcome === 'win' ? 180 : outcome === 'draw' ? 85 : 35) +
      opts.goalsFor * 45 +
      opts.tacklesWon * 15
  );
  const earnedXp = Math.max(
    50,
    90 +
      (outcome === 'win' ? 160 : outcome === 'draw' ? 75 : 40) +
      opts.goalsFor * 35 +
      opts.passesCompleted * 8
  );

  const nextXp = save.xp + earnedXp;
  const managerLevel = Math.max(1, 1 + Math.floor(nextXp / 400));

  const updatedChallenges = save.dailyChallenges.map((ch) => {
    if (ch.claimed) return ch;
    let delta = 0;
    if (ch.kind === 'goals') delta = opts.goalsFor;
    else if (ch.kind === 'passes') delta = opts.passesCompleted;
    else if (ch.kind === 'tackles') delta = opts.tacklesWon;
    else if (ch.kind === 'wins' && outcome === 'win') delta = 1;
    return {
      ...ch,
      progress: Math.min(ch.target, ch.progress + delta),
    };
  });

  let careerWins = save.careerWins;
  let careerDraws = save.careerDraws;
  let careerLosses = save.careerLosses;
  let careerPoints = save.careerPoints;
  let matchday = save.matchday;
  let trophies = save.trophies;

  if (opts.mode === 'career') {
    matchday += 1;
    if (outcome === 'win') {
      careerWins += 1;
      careerPoints += 3;
    } else if (outcome === 'draw') {
      careerDraws += 1;
      careerPoints += 1;
    } else {
      careerLosses += 1;
    }
    if ((matchday - 1) % 6 === 0 && careerPoints >= 10) {
      trophies += 1;
    }
  } else if (opts.mode === 'tournament' && outcome === 'win') {
    // caller increments trophy only on final win or can use outcome
  }

  return {
    save: {
      ...save,
      coins: save.coins + earnedCoins,
      xp: nextXp,
      managerLevel,
      matchday,
      careerWins,
      careerDraws,
      careerLosses,
      careerPoints,
      trophies,
      dailyChallenges: updatedChallenges,
    },
    earnedCoins,
    earnedXp,
    outcome,
  };
}

export function claimFootballDailyChallenge(
  save: FootballCareerSave,
  challengeId: string
): FootballCareerSave {
  const ch = save.dailyChallenges.find((c) => c.id === challengeId);
  if (!ch || ch.claimed || ch.progress < ch.target) return save;

  const nextXp = save.xp + ch.rewardXp;
  return {
    ...save,
    coins: save.coins + ch.rewardCoins,
    xp: nextXp,
    managerLevel: Math.max(1, 1 + Math.floor(nextXp / 400)),
    dailyChallenges: save.dailyChallenges.map((c) =>
      c.id === challengeId ? { ...c, claimed: true } : c
    ),
  };
}

export function buyFootballTransferPlayer(
  save: FootballCareerSave,
  player: PlayerProfile,
  coinCost: number
): { ok: boolean; save: FootballCareerSave; message: string } {
  if (save.ownedPlayerIds.includes(player.id)) {
    return { ok: false, save, message: `${player.name} is already in your club.` };
  }
  if (save.coins < coinCost) {
    return { ok: false, save, message: `Need ${coinCost} Coins to sign ${player.name}.` };
  }
  const nextOwned = [...save.ownedPlayerIds, player.id];
  const nextLineup =
    save.lineupPlayerIds.length < 5
      ? [...save.lineupPlayerIds, player.id]
      : [player.id, ...save.lineupPlayerIds.slice(0, 4)];
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - coinCost,
      ownedPlayerIds: nextOwned,
      lineupPlayerIds: nextLineup,
    },
    message: `Signed ${player.name} (${player.rating} OVR) for ${coinCost} Coins!`,
  };
}

export function trainFootballPlayer(
  save: FootballCareerSave,
  playerId: string,
  coinCost = 180
): { ok: boolean; save: FootballCareerSave; message: string } {
  const player = findFootballPlayerById(playerId);
  if (!player) return { ok: false, save, message: 'Player not found.' };
  const currentBoost = save.playerBoosts[playerId] ?? 0;
  if (player.rating + currentBoost >= 99) {
    return { ok: false, save, message: `${player.name} is already at 99 OVR max!` };
  }
  if (save.coins < coinCost) {
    return { ok: false, save, message: `Need ${coinCost} Coins for training camp.` };
  }
  return {
    ok: true,
    save: {
      ...save,
      coins: save.coins - coinCost,
      xp: save.xp + 60,
      managerLevel: Math.max(1, 1 + Math.floor((save.xp + 60) / 400)),
      playerBoosts: {
        ...save.playerBoosts,
        [playerId]: currentBoost + 1,
      },
    },
    message: `${player.name} trained to ${Math.min(99, player.rating + currentBoost + 1)} OVR!`,
  };
}

export function getTransferCostCoins(player: PlayerProfile): number {
  return Math.round(180 + Math.max(0, player.rating - 88) * 65);
}

// ---------------------------------------------------------------------------
// 3D Football Transfer Auction Engine (€M Budget Bidding)
// ---------------------------------------------------------------------------
export const FOOTBALL_AUCTION_BUDGET_M = 180;
export const FOOTBALL_MAX_SQUAD = 8;

export interface FootballAuctionState {
  userTeamId: string;
  pursesM: Record<string, number>;
  squads: Record<string, PlayerProfile[]>;
  pool: PlayerProfile[];
  lotIndex: number;
  currentBidM: number;
  highestBidderTeamId: string | null;
  hammerStage: HammerStage;
  statusBanner: string;
  logs: AuctionLogEntry[];
  completed: boolean;
  maxSquadSize: number;
}

export function createInitialFootballAuction(userTeamId: string): FootballAuctionState {
  const pursesM: Record<string, number> = {};
  const squads: Record<string, PlayerProfile[]> = {};
  const pool: PlayerProfile[] = [];

  for (const club of FOOTBALL_TEAMS) {
    const captain = club.players.find((p) => p.id === club.captainId) ?? club.players[0];
    const gk = club.players.find((p) => p.role === 'Goalkeeper') ?? club.players[club.players.length - 1];
    squads[club.id] = captain.id === gk.id ? [captain] : [captain, gk];
    pursesM[club.id] = FOOTBALL_AUCTION_BUDGET_M;
    for (const p of club.players) {
      if (p.id !== captain.id && p.id !== gk.id) {
        pool.push(p);
      }
    }
  }

  pool.sort((a, b) => b.rating - a.rating || a.name.localeCompare(b.name));
  const first = pool[0];
  const userClub = FOOTBALL_TEAMS.find((t) => t.id === userTeamId) ?? FOOTBALL_TEAMS[0];

  return {
    userTeamId: userClub.id,
    pursesM,
    squads,
    pool,
    lotIndex: 0,
    currentBidM: first ? first.basePriceCr : 12,
    highestBidderTeamId: null,
    hammerStage: 0,
    statusBanner: first
      ? `${first.name} (${first.role}) enters Transfer Auction at €${first.basePriceCr}M`
      : 'Auction Complete',
    logs: [
      {
        id: 1,
        text: `${userClub.shortName} kept club core (${squads[userClub.id].map((p) => p.name).join(', ')}).`,
        teamShort: userClub.shortName,
        color: userClub.primaryColor,
      },
    ],
    completed: pool.length === 0,
    maxSquadSize: FOOTBALL_MAX_SQUAD,
  };
}

export function getNextFootballBidM(state: FootballAuctionState, inc = 2): number {
  const player = state.completed ? null : state.pool[state.lotIndex];
  if (!player) return 0;
  if (!state.highestBidderTeamId) return player.basePriceCr;
  return state.currentBidM + inc;
}

export function placeFootballUserBid(
  state: FootballAuctionState,
  inc = 2
): FootballAuctionState {
  const player = state.completed ? null : state.pool[state.lotIndex];
  if (!player || state.highestBidderTeamId === state.userTeamId) return state;

  const amount = getNextFootballBidM(state, inc);
  const mySquad = state.squads[state.userTeamId] ?? [];
  const myPurse = state.pursesM[state.userTeamId] ?? 0;
  if (mySquad.length >= state.maxSquadSize || myPurse < amount) {
    return { ...state, statusBanner: 'Transfer budget or squad cap reached!' };
  }

  const club = FOOTBALL_TEAMS.find((t) => t.id === state.userTeamId) ?? FOOTBALL_TEAMS[0];
  const nextLogId = (state.logs[0]?.id ?? 0) + 1;
  return {
    ...state,
    currentBidM: amount,
    highestBidderTeamId: state.userTeamId,
    hammerStage: 0,
    statusBanner: `${club.shortName} bids €${amount}M for ${player.name}!`,
    logs: [
      { id: nextLogId, text: `${club.shortName} bid €${amount}M`, teamShort: club.shortName, color: club.secondaryColor },
      ...state.logs.slice(0, 12),
    ],
  };
}

export function resolveFootballAuctionLot(state: FootballAuctionState): FootballAuctionState {
  const player = state.completed ? null : state.pool[state.lotIndex];
  if (!player) return { ...state, completed: true };

  const winnerId = state.highestBidderTeamId;
  const nextPurses = { ...state.pursesM };
  const nextSquads = { ...state.squads };
  const nextLogId = (state.logs[0]?.id ?? 0) + 1;
  let logText = `${player.name} went UNSOLD`;

  if (winnerId) {
    const winClub = FOOTBALL_TEAMS.find((t) => t.id === winnerId);
    nextPurses[winnerId] = Math.max(0, (nextPurses[winnerId] ?? 0) - state.currentBidM);
    nextSquads[winnerId] = [...(nextSquads[winnerId] ?? []), player];
    logText = `SIGNED! ${player.name} to ${winClub?.shortName ?? winnerId} for €${state.currentBidM}M`;
  }

  const nextIndex = state.lotIndex + 1;
  const completed =
    nextIndex >= state.pool.length ||
    (nextSquads[state.userTeamId]?.length ?? 0) >= state.maxSquadSize;
  const nextPlayer = !completed ? state.pool[nextIndex] : null;

  return {
    ...state,
    pursesM: nextPurses,
    squads: nextSquads,
    lotIndex: nextIndex,
    currentBidM: nextPlayer ? nextPlayer.basePriceCr : 0,
    highestBidderTeamId: null,
    hammerStage: 0,
    completed,
    statusBanner: completed
      ? 'Transfer window closed — Ultimate Squad ready!'
      : `${logText} — Next: ${nextPlayer?.name}`,
    logs: [{ id: nextLogId, text: logText }, ...state.logs.slice(0, 12)],
  };
}

export function stepFootballAuctionAi(
  state: FootballAuctionState,
  rng: () => number = Math.random
): FootballAuctionState {
  const player = state.completed ? null : state.pool[state.lotIndex];
  if (!player) return state;

  const inc = state.currentBidM >= 26 ? 3 : 2;
  const candBid = getNextFootballBidM(state, inc);
  const valCap = player.basePriceCr + Math.max(2, (player.rating - 88) * 3.2);

  const rivals = FOOTBALL_TEAMS.filter(
    (t) =>
      t.id !== state.userTeamId &&
      t.id !== state.highestBidderTeamId &&
      (state.squads[t.id]?.length ?? 0) < state.maxSquadSize &&
      (state.pursesM[t.id] ?? 0) >= candBid &&
      candBid <= valCap
  );

  const bidChance = state.highestBidderTeamId ? (state.hammerStage === 0 ? 0.58 : 0.24) : 0.76;
  if (rivals.length > 0 && rng() < bidChance) {
    const bidder = rivals[Math.floor(rng() * rivals.length)];
    const nextLogId = (state.logs[0]?.id ?? 0) + 1;
    return {
      ...state,
      currentBidM: candBid,
      highestBidderTeamId: bidder.id,
      hammerStage: 0,
      statusBanner: `${bidder.shortName} bids €${candBid}M!`,
      logs: [
        { id: nextLogId, text: `${bidder.shortName} bid €${candBid}M`, teamShort: bidder.shortName },
        ...state.logs.slice(0, 12),
      ],
    };
  }

  if (state.hammerStage < 2) {
    const nextStage = (state.hammerStage + 1) as 1 | 2;
    return {
      ...state,
      hammerStage: nextStage,
      statusBanner: `${nextStage === 1 ? 'Going Once...' : 'Going Twice...'} (€${state.currentBidM}M)`,
    };
  }

  return resolveFootballAuctionLot(state);
}

export function passFootballAuctionLot(state: FootballAuctionState): FootballAuctionState {
  const player = state.completed ? null : state.pool[state.lotIndex];
  if (!player) return state;
  if (!state.highestBidderTeamId) {
    const aiClub = FOOTBALL_TEAMS.find(
      (t) =>
        t.id !== state.userTeamId &&
        (state.squads[t.id]?.length ?? 0) < state.maxSquadSize &&
        (state.pursesM[t.id] ?? 0) >= player.basePriceCr
    );
    if (aiClub) {
      return resolveFootballAuctionLot({
        ...state,
        highestBidderTeamId: aiClub.id,
        currentBidM: player.basePriceCr,
      });
    }
  }
  return resolveFootballAuctionLot(state);
}

export function autoCompleteFootballAuction(state: FootballAuctionState): FootballAuctionState {
  const userSquad = [...(state.squads[state.userTeamId] ?? [])];
  let userPurse = state.pursesM[state.userTeamId] ?? 0;

  for (let i = state.lotIndex; i < state.pool.length; i++) {
    if (userSquad.length >= state.maxSquadSize) break;
    const cand = state.pool[i];
    if (userPurse >= cand.basePriceCr && !userSquad.some((p) => p.id === cand.id)) {
      userSquad.push(cand);
      userPurse -= cand.basePriceCr;
    }
  }

  return {
    ...state,
    pursesM: { ...state.pursesM, [state.userTeamId]: userPurse },
    squads: { ...state.squads, [state.userTeamId]: userSquad },
    completed: true,
    statusBanner: `${userSquad.length}-man Football Squad drafted & locked!`,
  };
}
