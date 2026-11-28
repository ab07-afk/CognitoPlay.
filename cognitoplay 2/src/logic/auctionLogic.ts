import { IPL_TEAMS, getTeamsForSport } from '../data/sportsTeams';
import type {
  CricketAuctionState,
  PlayerProfile,
  SportId,
  TeamInfo,
  TournamentBracket,
  TournamentMatch,
} from '../types/game';

export const IPL_AUCTION_PURSE_CR = 100;
export const IPL_RETENTION_FEE_CR = 14;
export const IPL_MAX_SQUAD_SIZE = 7;

export function createInitialAuction(userTeamId: string): CricketAuctionState {
  const pursesCr: Record<string, number> = {};
  const squads: Record<string, PlayerProfile[]> = {};
  const pool: PlayerProfile[] = [];

  for (const team of IPL_TEAMS) {
    const captain = team.players.find((p) => p.id === team.captainId) ?? team.players[0];
    squads[team.id] = [captain];
    pursesCr[team.id] = IPL_AUCTION_PURSE_CR - IPL_RETENTION_FEE_CR;

    for (const p of team.players) {
      if (p.id !== captain.id) {
        pool.push(p);
      }
    }
  }

  // Interleave marquee players across franchises for lively bidding order
  pool.sort((a, b) => {
    if (b.rating !== a.rating) return b.rating - a.rating;
    return a.name.localeCompare(b.name);
  });

  const firstPlayer = pool[0];
  const userTeam = IPL_TEAMS.find((t) => t.id === userTeamId) ?? IPL_TEAMS[0];

  return {
    userTeamId: userTeam.id,
    pursesCr,
    squads,
    pool,
    lotIndex: 0,
    currentBidCr: firstPlayer ? firstPlayer.basePriceCr : 2,
    highestBidderTeamId: null,
    hammerStage: 0,
    statusBanner: firstPlayer
      ? `${firstPlayer.name} (${firstPlayer.role}) enters at ₹${firstPlayer.basePriceCr.toFixed(2)} Cr`
      : 'Auction Complete',
    logs: [
      {
        id: 1,
        text: `${userTeam.shortName} retained captain ${squads[userTeam.id][0].name} for ₹${IPL_RETENTION_FEE_CR} Cr.`,
        teamShort: userTeam.shortName,
        color: userTeam.primaryColor,
      },
    ],
    completed: pool.length === 0,
    maxSquadSize: IPL_MAX_SQUAD_SIZE,
  };
}

export function getCurrentAuctionPlayer(state: CricketAuctionState): PlayerProfile | null {
  if (state.completed || state.lotIndex >= state.pool.length) return null;
  return state.pool[state.lotIndex];
}

export function canTeamBid(
  state: CricketAuctionState,
  teamId: string,
  nextBidCr: number
): boolean {
  if (state.completed) return false;
  const squad = state.squads[teamId] ?? [];
  if (squad.length >= state.maxSquadSize) return false;
  const purse = state.pursesCr[teamId] ?? 0;
  return purse >= nextBidCr;
}

export function getNextBidAmount(state: CricketAuctionState, incrementCr = 0.5): number {
  const player = getCurrentAuctionPlayer(state);
  if (!player) return 0;
  if (!state.highestBidderTeamId) {
    return player.basePriceCr;
  }
  return Number((state.currentBidCr + incrementCr).toFixed(2));
}

export function placeUserBid(
  state: CricketAuctionState,
  incrementCr = 0.5
): CricketAuctionState {
  const player = getCurrentAuctionPlayer(state);
  if (!player || state.completed) return state;
  if (state.highestBidderTeamId === state.userTeamId) return state;

  const bidAmount = getNextBidAmount(state, incrementCr);
  if (!canTeamBid(state, state.userTeamId, bidAmount)) {
    return {
      ...state,
      statusBanner: 'Purse limit or max squad reached!',
    };
  }

  const userTeam = IPL_TEAMS.find((t) => t.id === state.userTeamId) ?? IPL_TEAMS[0];
  const nextLogId = (state.logs[0]?.id ?? 0) + 1;
  return {
    ...state,
    currentBidCr: bidAmount,
    highestBidderTeamId: state.userTeamId,
    hammerStage: 0,
    statusBanner: `${userTeam.shortName} bids ₹${bidAmount.toFixed(2)} Cr for ${player.name}!`,
    logs: [
      {
        id: nextLogId,
        text: `${userTeam.shortName} bid ₹${bidAmount.toFixed(2)} Cr`,
        teamShort: userTeam.shortName,
        color: userTeam.primaryColor,
      },
      ...state.logs.slice(0, 14),
    ],
  };
}

function getAiValuationCap(player: PlayerProfile, teamId: string): number {
  const baseCap = 2.0 + Math.max(0, player.rating - 86) * 1.45;
  const homeBonus = player.teamId === teamId ? 2.5 : 0;
  return Number((baseCap + homeBonus).toFixed(2));
}

export function resolveCurrentLot(state: CricketAuctionState): CricketAuctionState {
  const player = getCurrentAuctionPlayer(state);
  if (!player) return { ...state, completed: true };

  const winnerId = state.highestBidderTeamId;
  const nextPurses = { ...state.pursesCr };
  const nextSquads = { ...state.squads };
  const nextLogId = (state.logs[0]?.id ?? 0) + 1;
  let logText = `${player.name} went UNSOLD`;
  let logTeam: string | undefined;
  let logColor: string | undefined;

  if (winnerId) {
    const winTeam = IPL_TEAMS.find((t) => t.id === winnerId);
    nextPurses[winnerId] = Number(
      Math.max(0, (nextPurses[winnerId] ?? 0) - state.currentBidCr).toFixed(2)
    );
    nextSquads[winnerId] = [...(nextSquads[winnerId] ?? []), player];
    logText = `SOLD! ${player.name} to ${winTeam?.shortName ?? winnerId.toUpperCase()} for ₹${state.currentBidCr.toFixed(2)} Cr`;
    logTeam = winTeam?.shortName;
    logColor = winTeam?.primaryColor;
  }

  const nextIndex = state.lotIndex + 1;
  const completed =
    nextIndex >= state.pool.length ||
    (nextSquads[state.userTeamId]?.length ?? 0) >= state.maxSquadSize;
  const nextPlayer = !completed ? state.pool[nextIndex] : null;

  return {
    ...state,
    pursesCr: nextPurses,
    squads: nextSquads,
    lotIndex: nextIndex,
    currentBidCr: nextPlayer ? nextPlayer.basePriceCr : 0,
    highestBidderTeamId: null,
    hammerStage: 0,
    completed,
    statusBanner: completed
      ? 'Squad locked! Ready for the IPL stadium!'
      : `${logText} — Next: ${nextPlayer?.name}`,
    logs: [
      {
        id: nextLogId,
        text: logText,
        teamShort: logTeam,
        color: logColor,
      },
      ...state.logs.slice(0, 14),
    ],
  };
}

export function simulateAiAuctionStep(
  state: CricketAuctionState,
  rng: () => number = Math.random
): CricketAuctionState {
  const player = getCurrentAuctionPlayer(state);
  if (!player || state.completed) return state;

  const increment = state.currentBidCr >= 8 ? 0.5 : 0.25;
  const candidateBid = getNextBidAmount(state, increment);

  // Pick interested AI franchises
  const interested = IPL_TEAMS.filter((t) => {
    if (t.id === state.userTeamId) return false;
    if (t.id === state.highestBidderTeamId) return false;
    if (!canTeamBid(state, t.id, candidateBid)) return false;
    const cap = getAiValuationCap(player, t.id);
    return candidateBid <= cap;
  });

  // Higher probability to counter-bid early; drops as hammer advances
  const bidChance = state.highestBidderTeamId ? (state.hammerStage === 0 ? 0.62 : 0.28) : 0.78;
  if (interested.length > 0 && rng() < bidChance) {
    const bidder = interested[Math.floor(rng() * interested.length)];
    const nextLogId = (state.logs[0]?.id ?? 0) + 1;
    return {
      ...state,
      currentBidCr: candidateBid,
      highestBidderTeamId: bidder.id,
      hammerStage: 0,
      statusBanner: `${bidder.shortName} paddles up: ₹${candidateBid.toFixed(2)} Cr!`,
      logs: [
        {
          id: nextLogId,
          text: `${bidder.shortName} bid ₹${candidateBid.toFixed(2)} Cr`,
          teamShort: bidder.shortName,
          color: bidder.primaryColor,
        },
        ...state.logs.slice(0, 14),
      ],
    };
  }

  // Advance hammer countdown
  if (state.hammerStage < 2) {
    const nextStage = (state.hammerStage + 1) as 1 | 2;
    const label = nextStage === 1 ? 'Going Once...' : 'Going Twice...';
    const leader = state.highestBidderTeamId
      ? IPL_TEAMS.find((t) => t.id === state.highestBidderTeamId)?.shortName
      : 'Opening Price';
    return {
      ...state,
      hammerStage: nextStage,
      statusBanner: `${label} (${leader} ₹${state.currentBidCr.toFixed(2)} Cr)`,
    };
  }

  // Hammer falls -> resolve lot
  return resolveCurrentLot(state);
}

export function passCurrentLot(state: CricketAuctionState): CricketAuctionState {
  const player = getCurrentAuctionPlayer(state);
  if (!player || state.completed) return state;

  // If no one bid yet, let an AI franchise optionally pick them up at base price before resolving
  if (!state.highestBidderTeamId) {
    const aiBuyer = IPL_TEAMS.find(
      (t) =>
        t.id !== state.userTeamId &&
        canTeamBid(state, t.id, player.basePriceCr) &&
        getAiValuationCap(player, t.id) >= player.basePriceCr
    );
    if (aiBuyer) {
      const withAi: CricketAuctionState = {
        ...state,
        highestBidderTeamId: aiBuyer.id,
        currentBidCr: player.basePriceCr,
      };
      return resolveCurrentLot(withAi);
    }
  }
  return resolveCurrentLot(state);
}

export function autoCompleteAuction(state: CricketAuctionState): CricketAuctionState {
  let curr = state;
  const userSquad = [...(curr.squads[curr.userTeamId] ?? [])];
  let userPurse = curr.pursesCr[curr.userTeamId] ?? 0;

  for (let i = curr.lotIndex; i < curr.pool.length; i++) {
    if (userSquad.length >= curr.maxSquadSize) break;
    const candidate = curr.pool[i];
    if (userPurse >= candidate.basePriceCr && !userSquad.some((p) => p.id === candidate.id)) {
      userSquad.push(candidate);
      userPurse = Number((userPurse - candidate.basePriceCr).toFixed(2));
    }
  }

  curr = {
    ...curr,
    pursesCr: {
      ...curr.pursesCr,
      [curr.userTeamId]: userPurse,
    },
    squads: {
      ...curr.squads,
      [curr.userTeamId]: userSquad,
    },
    completed: true,
    statusBanner: `${userSquad.length}-player IPL squad locked & ready!`,
  };
  return curr;
}

// ---------------------------------------------------------------------------
// 3-Round Tournament Bracket Engine (Quarterfinal -> Semifinal -> Final)
// ---------------------------------------------------------------------------
export function createTournamentBracket(sport: SportId, userTeam: TeamInfo): TournamentBracket {
  const others = getTeamsForSport(sport).filter((t) => t.id !== userTeam.id);
  const roundNames: Record<1 | 2 | 3, string> = {
    1: 'Quarterfinal',
    2: 'Semifinal',
    3: 'Championship Final',
  };

  const matches: TournamentMatch[] = ([1, 2, 3] as const).map((round, idx) => {
    const oppTeam = others[(idx * 2 + 1) % others.length] ?? others[0] ?? userTeam;
    const oppPlayer = oppTeam.players[idx % oppTeam.players.length] ?? oppTeam.players[0];
    return {
      round,
      roundName: roundNames[round],
      opponentTeam: oppTeam,
      opponentPlayer: oppPlayer,
    };
  });

  return {
    userTeam,
    currentRound: 1,
    matches,
    champion: false,
    eliminated: false,
  };
}

export function advanceTournamentBracket(
  bracket: TournamentBracket,
  won: boolean,
  userScore: number,
  opponentScore: number
): TournamentBracket {
  const updatedMatches = bracket.matches.map((m) =>
    m.round === bracket.currentRound
      ? { ...m, won, userScore, opponentScore }
      : m
  );

  if (!won) {
    return {
      ...bracket,
      matches: updatedMatches,
      eliminated: true,
    };
  }

  if (bracket.currentRound >= 3) {
    return {
      ...bracket,
      matches: updatedMatches,
      champion: true,
    };
  }

  return {
    ...bracket,
    matches: updatedMatches,
    currentRound: (bracket.currentRound + 1) as 2 | 3,
  };
}
