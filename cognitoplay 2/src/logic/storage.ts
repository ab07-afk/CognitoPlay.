import type { GameId, GameRecord, PlayerProfile, PlayerStatsStore } from '../types/game';
import {
  createDefaultFootballSave,
  refreshDailyChallengesIfNeeded,
  type FootballCareerSave,
} from './footballLogic';

const STORAGE_KEY = 'cognitoplay_arcade_stats_v2';
const IPL_SQUADS_KEY = 'cognitoplay_ipl_auction_squads_v1';
const FOOTBALL_SAVE_KEY = 'cognitoplay_strike_zone_ama_v1';

const ALL_GAME_IDS: GameId[] = [
  'cricket',
  'football',
  'shooting',
  'darts',
  'badminton',
  'hoops',
  'memory',
  'maths',
  'spellbee',
  'wordle',
];

function createDefaultRecord(): GameRecord {
  return {
    bestScore: 0,
    gamesPlayed: 0,
    wins: 0,
    highestLevel: 1,
    lastPlayedAt: '',
  };
}

export function createDefaultStats(): PlayerStatsStore {
  const records = {} as Record<GameId, GameRecord>;
  for (const id of ALL_GAME_IDS) {
    records[id] = createDefaultRecord();
  }
  return {
    muted: false,
    records,
  };
}

export function loadStats(): PlayerStatsStore {
  const base = createDefaultStats();
  if (typeof window === 'undefined' || !window.localStorage) {
    return base;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<PlayerStatsStore>;
    const merged = createDefaultStats();
    if (typeof parsed.muted === 'boolean') {
      merged.muted = parsed.muted;
    }
    if (parsed.records && typeof parsed.records === 'object') {
      for (const id of ALL_GAME_IDS) {
        const rec = parsed.records[id];
        if (rec && typeof rec === 'object') {
          merged.records[id] = {
            bestScore: Number(rec.bestScore) || 0,
            gamesPlayed: Number(rec.gamesPlayed) || 0,
            wins: Number(rec.wins) || 0,
            highestLevel: Math.max(1, Number(rec.highestLevel) || 1),
            lastPlayedAt: typeof rec.lastPlayedAt === 'string' ? rec.lastPlayedAt : '',
          };
        }
      }
    }
    return merged;
  } catch {
    return base;
  }
}

export function saveStats(store: PlayerStatsStore): void {
  if (typeof window === 'undefined' || !window.localStorage) {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota errors
  }
}

export function recordGameResult(
  store: PlayerStatsStore,
  gameId: GameId,
  score: number,
  won: boolean,
  playedLevel = 1,
  maxLevels: number | null = null
): PlayerStatsStore {
  const prev = store.records[gameId] ?? createDefaultRecord();
  let nextHighest = Math.max(1, prev.highestLevel);
  if (won && playedLevel >= nextHighest) {
    const candidate = playedLevel + 1;
    nextHighest = maxLevels !== null ? Math.min(maxLevels, candidate) : candidate;
  }

  const nextRecord: GameRecord = {
    bestScore: Math.max(prev.bestScore, Math.round(score)),
    gamesPlayed: prev.gamesPlayed + 1,
    wins: prev.wins + (won ? 1 : 0),
    highestLevel: nextHighest,
    lastPlayedAt: new Date().toISOString(),
  };
  const updated: PlayerStatsStore = {
    ...store,
    records: {
      ...store.records,
      [gameId]: nextRecord,
    },
  };
  saveStats(updated);
  return updated;
}

export interface SavedIplSquads {
  selectedTeamId: string;
  squads: Record<string, PlayerProfile[]>;
  pursesCr: Record<string, number>;
}

export function loadSavedIplSquads(): SavedIplSquads | null {
  if (typeof window === 'undefined' || !window.localStorage) return null;
  try {
    const raw = window.localStorage.getItem(IPL_SQUADS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedIplSquads;
    if (!parsed || typeof parsed.selectedTeamId !== 'string' || !parsed.squads) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function saveIplSquads(data: SavedIplSquads): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(IPL_SQUADS_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadFootballCareer(): FootballCareerSave {
  const base = createDefaultFootballSave();
  if (typeof window === 'undefined' || !window.localStorage) return base;
  try {
    const raw = window.localStorage.getItem(FOOTBALL_SAVE_KEY);
    if (!raw) return base;
    const parsed = JSON.parse(raw) as Partial<FootballCareerSave>;
    const merged: FootballCareerSave = {
      ...base,
      ...parsed,
      ownedPlayerIds:
        Array.isArray(parsed.ownedPlayerIds) && parsed.ownedPlayerIds.length > 0
          ? parsed.ownedPlayerIds
          : base.ownedPlayerIds,
      lineupPlayerIds:
        Array.isArray(parsed.lineupPlayerIds) && parsed.lineupPlayerIds.length > 0
          ? parsed.lineupPlayerIds
          : base.lineupPlayerIds,
      playerBoosts:
        parsed.playerBoosts && typeof parsed.playerBoosts === 'object'
          ? parsed.playerBoosts
          : {},
      dailyChallenges:
        Array.isArray(parsed.dailyChallenges) && parsed.dailyChallenges.length > 0
          ? parsed.dailyChallenges
          : base.dailyChallenges,
    };
    return refreshDailyChallengesIfNeeded(merged);
  } catch {
    return base;
  }
}

export function saveFootballCareer(save: FootballCareerSave): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(FOOTBALL_SAVE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota errors
  }
}
