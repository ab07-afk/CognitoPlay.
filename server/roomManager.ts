import crypto from 'node:crypto';
import type {
  CoinSide,
  CricketDeliveryType,
  MultiplayerParticipant,
  MultiplayerRoomSnapshot,
  MultiplayerSettings,
  SportId,
} from '../src/types/game.ts';
import {
  advanceFromInningsBreak,
  applyCricketBallOutcome,
  applyCricketTossChoice,
  createInitialCricketLiveState,
  isValidSportId,
  resolveCricketCoinToss,
  sanitizeDisplayName,
  sanitizeMultiplayerSettings,
  sanitizeRoomCode,
} from '../src/logic/multiplayerLogic.ts';

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MAX_ROOMS = 500;
const ROOM_TTL_MS = 60 * 60 * 1000;

export interface RoomRecord {
  snapshot: MultiplayerRoomSnapshot;
  updatedAt: number;
  cricketDeliverySeq: number;
}

export interface JoinOrCreateIdentity {
  name?: unknown;
  teamId?: unknown;
  playerId?: unknown;
  playerName?: unknown;
}

export type ActionResult<T = MultiplayerRoomSnapshot> =
  | { ok: true; room: T; broadcastPayload?: Record<string, unknown> }
  | { ok: false; error: string };

function sanitizeShortString(raw: unknown, fallback: string, maxLen = 32): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().slice(0, maxLen);
  return cleaned.length > 0 ? cleaned : fallback;
}

function buildParticipant(
  role: 'host' | 'guest',
  identity: JoinOrCreateIdentity
): MultiplayerParticipant {
  const defaultName = role === 'host' ? 'Host Player' : 'Challenger';
  return {
    role,
    name: sanitizeDisplayName(identity.name, defaultName),
    teamId: sanitizeShortString(identity.teamId, 'default', 24),
    playerId: sanitizeShortString(identity.playerId, 'p1', 36),
    playerName: sanitizeShortString(identity.playerName, defaultName, 36),
    score: 0,
    secondaryStat: '',
    finished: false,
    connected: true,
  };
}

export class RoomManager {
  rooms: Map<string, RoomRecord>;

  constructor() {
    this.rooms = new Map();
  }

  getRoomCount(): number {
    return this.rooms.size;
  }

  cleanupExpired(now = Date.now()): void {
    for (const [code, rec] of this.rooms.entries()) {
      if (now - rec.updatedAt > ROOM_TTL_MS) {
        this.rooms.delete(code);
      }
    }
  }

  private generateUniqueCode(): string {
    for (let attempt = 0; attempt < 24; attempt++) {
      let code = '';
      for (let i = 0; i < 6; i++) {
        code += CODE_ALPHABET[crypto.randomInt(0, CODE_ALPHABET.length)];
      }
      if (!this.rooms.has(code)) return code;
    }
    throw new Error('Failed to allocate unique room code');
  }

  getSnapshot(rawCode: unknown): MultiplayerRoomSnapshot | null {
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    return rec ? rec.snapshot : null;
  }

  createRoom(
    rawSport: unknown,
    rawSettings: Partial<MultiplayerSettings> | undefined,
    hostIdentity: JoinOrCreateIdentity,
    approved = true
  ): ActionResult {
    this.cleanupExpired();
    if (!isValidSportId(rawSport)) {
      return { ok: false, error: 'Unsupported sport for multiplayer.' };
    }
    if (!approved) {
      return { ok: false, error: 'Please approve multiplayer settings first.' };
    }
    if (this.rooms.size >= MAX_ROOMS) {
      return { ok: false, error: 'Multiplayer lobby is temporarily full. Try again shortly.' };
    }

    const code = this.generateUniqueCode();
    const settings = sanitizeMultiplayerSettings(rawSettings);
    const host = buildParticipant('host', hostIdentity);

    const snapshot: MultiplayerRoomSnapshot = {
      code,
      sport: rawSport as SportId,
      status: 'lobby',
      approved: true,
      settings,
      host,
      guest: null,
      startedAt: null,
      winnerRole: null,
      cricket: rawSport === 'cricket' ? createInitialCricketLiveState(settings) : null,
    };

    this.rooms.set(code, {
      snapshot,
      updatedAt: Date.now(),
      cricketDeliverySeq: 0,
    });

    return { ok: true, room: snapshot };
  }

  updateHostSettings(
    rawCode: unknown,
    role: 'host' | 'guest',
    rawSettings: Partial<MultiplayerSettings> | undefined
  ): ActionResult {
    if (role !== 'host') {
      return { ok: false, error: 'Only the host can change room settings.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec) return { ok: false, error: 'Room not found.' };
    if (rec.snapshot.status !== 'lobby') {
      return { ok: false, error: 'Cannot change settings after the match has started.' };
    }

    const settings = sanitizeMultiplayerSettings(rawSettings);
    rec.snapshot = {
      ...rec.snapshot,
      settings,
      cricket:
        rec.snapshot.sport === 'cricket' ? createInitialCricketLiveState(settings) : null,
    };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  joinRoom(rawCode: unknown, guestIdentity: JoinOrCreateIdentity): ActionResult {
    this.cleanupExpired();
    const code = sanitizeRoomCode(rawCode);
    if (code.length < 4) {
      return { ok: false, error: 'Enter a valid 6-character room code.' };
    }
    const rec = this.rooms.get(code);
    if (!rec) {
      return { ok: false, error: `Room ${code} was not found or has expired.` };
    }
    const snap = rec.snapshot;
    if (snap.guest && snap.guest.connected) {
      return { ok: false, error: `Room ${code} already has 2 players.` };
    }

    const guest = buildParticipant('guest', guestIdentity);
    rec.snapshot = {
      ...snap,
      guest,
    };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  setParticipantDisconnected(rawCode: unknown, role: 'host' | 'guest'): MultiplayerRoomSnapshot | null {
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec) return null;

    if (role === 'host') {
      rec.snapshot = {
        ...rec.snapshot,
        host: { ...rec.snapshot.host, connected: false },
      };
    } else if (rec.snapshot.guest) {
      rec.snapshot = {
        ...rec.snapshot,
        guest: { ...rec.snapshot.guest, connected: false },
      };
    }
    rec.updatedAt = Date.now();
    return rec.snapshot;
  }

  startMatch(rawCode: unknown, requesterRole: 'host' | 'guest'): ActionResult {
    if (requesterRole !== 'host') {
      return { ok: false, error: 'Only the room host can start the match.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec) return { ok: false, error: 'Room not found.' };
    const snap = rec.snapshot;
    if (!snap.guest || !snap.guest.connected) {
      return { ok: false, error: 'Waiting for Player 2 to join with the room code.' };
    }

    rec.snapshot = {
      ...snap,
      status: 'playing',
      startedAt: Date.now(),
      winnerRole: null,
      host: { ...snap.host, score: 0, secondaryStat: '', finished: false },
      guest: { ...snap.guest, score: 0, secondaryStat: '', finished: false },
      cricket: snap.sport === 'cricket' ? createInitialCricketLiveState(snap.settings) : null,
    };
    rec.cricketDeliverySeq = 0;
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  rematch(rawCode: unknown, requesterRole: 'host' | 'guest'): ActionResult {
    if (requesterRole !== 'host' && requesterRole !== 'guest') {
      return { ok: false, error: 'Invalid player role.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec) return { ok: false, error: 'Room not found.' };
    const snap = rec.snapshot;
    if (!snap.guest) {
      return { ok: false, error: 'Need 2 players for a rematch.' };
    }

    rec.snapshot = {
      ...snap,
      status: 'playing',
      startedAt: Date.now(),
      winnerRole: null,
      host: { ...snap.host, score: 0, secondaryStat: '', finished: false },
      guest: { ...snap.guest, score: 0, secondaryStat: '', finished: false },
      cricket: snap.sport === 'cricket' ? createInitialCricketLiveState(snap.settings) : null,
    };
    rec.cricketDeliverySeq = 0;
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleCricketTossCall(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    call: unknown
  ): ActionResult {
    if (call !== 'heads' && call !== 'tails') {
      return { ok: false, error: 'Invalid coin call.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || !rec.snapshot.cricket) return { ok: false, error: 'Cricket room not found.' };
    const c = rec.snapshot.cricket;
    if (c.phase !== 'toss_call') return { ok: false, error: 'Toss call phase already complete.' };
    if (requesterRole !== c.tossCaller) {
      return { ok: false, error: 'Only the toss caller can call Heads or Tails.' };
    }

    const updatedCricket = resolveCricketCoinToss(c, call as CoinSide, () =>
      crypto.randomInt(0, 2) === 0 ? 0.25 : 0.75
    );
    rec.snapshot = { ...rec.snapshot, cricket: updatedCricket };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleCricketTossChoice(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    choice: unknown
  ): ActionResult {
    if (choice !== 'bat' && choice !== 'bowl') {
      return { ok: false, error: 'Choose either bat or bowl.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || !rec.snapshot.cricket) return { ok: false, error: 'Cricket room not found.' };
    const c = rec.snapshot.cricket;
    if (c.phase !== 'toss_choice') return { ok: false, error: 'Not in toss choice phase.' };
    if (requesterRole !== c.tossWinner) {
      return { ok: false, error: 'Only the toss winner can choose Bat or Bowl.' };
    }

    const updatedCricket = applyCricketTossChoice(c, requesterRole, choice);
    rec.snapshot = { ...rec.snapshot, cricket: updatedCricket };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleCricketBowl(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    rawDelivery: unknown
  ): ActionResult {
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || !rec.snapshot.cricket) return { ok: false, error: 'Cricket room not found.' };
    const c = rec.snapshot.cricket;
    if (c.phase !== 'innings1' && c.phase !== 'innings2') {
      return { ok: false, error: 'Match is not in an active innings.' };
    }
    const bowlingRole = c.battingRole === 'host' ? 'guest' : 'host';
    if (requesterRole !== bowlingRole) {
      return { ok: false, error: 'Only the bowling player can deliver the ball.' };
    }

    const deliveryType: CricketDeliveryType =
      rawDelivery === 'yorker' || rawDelivery === 'swing' || rawDelivery === 'bouncer'
        ? rawDelivery
        : 'swing';

    rec.cricketDeliverySeq += 1;
    const speedMult =
      deliveryType === 'yorker' ? 1.12 : deliveryType === 'bouncer' ? 1.04 : 0.96;
    const swingDir =
      deliveryType === 'swing'
        ? crypto.randomInt(0, 2) === 0
          ? -1
          : 1
        : (crypto.randomInt(-50, 51) / 100) * 0.4;

    rec.updatedAt = Date.now();
    return {
      ok: true,
      room: rec.snapshot,
      broadcastPayload: {
        type: 'cricket:delivery',
        seq: rec.cricketDeliverySeq,
        deliveryType,
        speedMult,
        swingDir,
        bowlerRole: bowlingRole,
      },
    };
  }

  handleCricketBallResult(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    runsRaw: unknown,
    isWicketRaw: unknown,
    calloutRaw: unknown
  ): ActionResult {
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || !rec.snapshot.cricket) return { ok: false, error: 'Cricket room not found.' };
    const c = rec.snapshot.cricket;
    if (c.phase !== 'innings1' && c.phase !== 'innings2') {
      return { ok: false, error: 'Not in active innings.' };
    }
    if (requesterRole !== c.battingRole) {
      return { ok: false, error: 'Only the batting side resolves shot contact.' };
    }

    const allowedRuns = new Set([0, 1, 2, 3, 4, 6]);
    const runs = typeof runsRaw === 'number' && allowedRuns.has(runsRaw) ? runsRaw : 0;
    const isWicket = Boolean(isWicketRaw);
    const callout = sanitizeShortString(calloutRaw, isWicket ? 'OUT!' : `${runs} Runs`, 48);

    const updatedCricket = applyCricketBallOutcome(c, runs, isWicket, callout);

    let host = rec.snapshot.host;
    let guest = rec.snapshot.guest;
    if (c.battingRole === 'host') {
      host = {
        ...host,
        score: updatedCricket.innings === 1 && updatedCricket.phase !== 'innings_break'
          ? updatedCricket.runs
          : updatedCricket.innings === 1
            ? updatedCricket.innings1Runs
            : updatedCricket.runs,
        secondaryStat: `${updatedCricket.runs}/${updatedCricket.wickets}`,
      };
    } else if (guest) {
      guest = {
        ...guest,
        score: updatedCricket.innings === 1 && updatedCricket.phase !== 'innings_break'
          ? updatedCricket.runs
          : updatedCricket.innings === 1
            ? updatedCricket.innings1Runs
            : updatedCricket.runs,
        secondaryStat: `${updatedCricket.runs}/${updatedCricket.wickets}`,
      };
    }

    // Ensure innings1 score stays visible on the player who batted first
    if (updatedCricket.innings === 2 || updatedCricket.phase === 'complete') {
      if (updatedCricket.firstBatter === 'host') {
        host = {
          ...host,
          score: updatedCricket.innings1Runs,
          secondaryStat: `${updatedCricket.innings1Runs}/${updatedCricket.innings1Wickets}`,
        };
        if (guest) {
          guest = {
            ...guest,
            score: updatedCricket.runs,
            secondaryStat: `${updatedCricket.runs}/${updatedCricket.wickets}`,
          };
        }
      } else {
        if (guest) {
          guest = {
            ...guest,
            score: updatedCricket.innings1Runs,
            secondaryStat: `${updatedCricket.innings1Runs}/${updatedCricket.innings1Wickets}`,
          };
        }
        host = {
          ...host,
          score: updatedCricket.runs,
          secondaryStat: `${updatedCricket.runs}/${updatedCricket.wickets}`,
        };
      }
    }

    const isComplete = updatedCricket.phase === 'complete';
    rec.snapshot = {
      ...rec.snapshot,
      status: isComplete ? 'finished' : 'playing',
      winnerRole: isComplete ? updatedCricket.winnerRole : null,
      host: { ...host, finished: isComplete },
      guest: guest ? { ...guest, finished: isComplete } : null,
      cricket: updatedCricket,
    };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleCricketNextInnings(rawCode: unknown, requesterRole: 'host' | 'guest'): ActionResult {
    if (requesterRole !== 'host' && requesterRole !== 'guest') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || !rec.snapshot.cricket) return { ok: false, error: 'Cricket room not found.' };
    if (rec.snapshot.cricket.phase !== 'innings_break') {
      return { ok: false, error: 'Not at innings break.' };
    }

    const nextCricket = advanceFromInningsBreak(rec.snapshot.cricket);
    rec.snapshot = { ...rec.snapshot, cricket: nextCricket };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handlePlayerProgress(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    scoreRaw: unknown,
    secondaryRaw: unknown,
    finishedRaw: unknown
  ): ActionResult {
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec) return { ok: false, error: 'Room not found.' };

    const score =
      typeof scoreRaw === 'number' && Number.isFinite(scoreRaw)
        ? Math.max(0, Math.min(99999, Math.round(scoreRaw)))
        : 0;
    const secondaryStat = sanitizeShortString(secondaryRaw, '', 32);
    const finished = Boolean(finishedRaw);

    let host = rec.snapshot.host;
    let guest = rec.snapshot.guest;
    if (requesterRole === 'host') {
      host = { ...host, score, secondaryStat, finished };
    } else if (guest) {
      guest = { ...guest, score, secondaryStat, finished };
    }

    let status = rec.snapshot.status;
    let winnerRole = rec.snapshot.winnerRole;
    if (host.finished && guest && guest.finished) {
      status = 'finished';
      winnerRole =
        host.score > guest.score ? 'host' : guest.score > host.score ? 'guest' : 'tie';
    }

    rec.snapshot = {
      ...rec.snapshot,
      status,
      winnerRole,
      host,
      guest,
    };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleBadmintonPoint(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    scorerRoleRaw: unknown,
    rallyRaw: unknown
  ): ActionResult {
    if (requesterRole !== 'host' && requesterRole !== 'guest') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const scorerRole = scorerRoleRaw === 'guest' ? 'guest' : 'host';
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || rec.snapshot.sport !== 'badminton') {
      return { ok: false, error: 'Badminton room not found.' };
    }
    if (rec.snapshot.status !== 'playing' || !rec.snapshot.guest) {
      return { ok: false, error: 'Match is not active.' };
    }

    const rally =
      typeof rallyRaw === 'number' && Number.isFinite(rallyRaw)
        ? Math.max(0, Math.min(200, Math.round(rallyRaw)))
        : 0;
    const targetPts = rec.snapshot.settings.badmintonWinPoints;

    let host = rec.snapshot.host;
    let guest = rec.snapshot.guest;
    if (scorerRole === 'host') {
      host = { ...host, score: host.score + 1, secondaryStat: `Best Rally ${rally}` };
    } else {
      guest = { ...guest, score: guest.score + 1, secondaryStat: `Best Rally ${rally}` };
    }

    const hostWon = host.score >= targetPts;
    const guestWon = guest.score >= targetPts;
    const done = hostWon || guestWon;

    rec.snapshot = {
      ...rec.snapshot,
      status: done ? 'finished' : 'playing',
      winnerRole: hostWon ? 'host' : guestWon ? 'guest' : null,
      host: { ...host, finished: done },
      guest: { ...guest, finished: done },
    };
    rec.updatedAt = Date.now();
    return { ok: true, room: rec.snapshot };
  }

  handleFootballGoal(
    rawCode: unknown,
    requesterRole: 'host' | 'guest',
    scorerRoleRaw: unknown
  ): ActionResult {
    if (requesterRole !== 'host' && requesterRole !== 'guest') {
      return { ok: false, error: 'Unauthorized.' };
    }
    const scorerRole = scorerRoleRaw === 'guest' ? 'guest' : 'host';
    const code = sanitizeRoomCode(rawCode);
    const rec = this.rooms.get(code);
    if (!rec || rec.snapshot.sport !== 'football') {
      return { ok: false, error: 'Football room not found.' };
    }
    if (rec.snapshot.status !== 'playing' || !rec.snapshot.guest) {
      return { ok: false, error: 'Match is not active.' };
    }

    let host = rec.snapshot.host;
    let guest = rec.snapshot.guest;
    if (scorerRole === 'host') {
      host = { ...host, score: host.score + 1, secondaryStat: `Goals ${host.score + 1}` };
    } else {
      guest = { ...guest, score: guest.score + 1, secondaryStat: `Goals ${guest.score + 1}` };
    }

    rec.snapshot = {
      ...rec.snapshot,
      host,
      guest,
    };
    rec.updatedAt = Date.now();
    return {
      ok: true,
      room: rec.snapshot,
      broadcastPayload: {
        type: 'football:goal_event',
        scorerRole,
        hostScore: host.score,
        guestScore: guest.score,
      },
    };
  }
}
