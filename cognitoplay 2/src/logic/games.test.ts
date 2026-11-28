import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateWordleGuess, getWordleTargetForLevel, isValidWordleGuess, mergeKeyboardStates } from './wordleLogic';
import {
  SPELL_BEE_PUZZLES,
  getSpellBeePuzzleForLevel,
  validateSpellBeeWord,
  scoreSpellBeeWord,
  getSpellBeeRank,
  getSpellBeeMaxScore,
} from './spellBeeLogic';
import { generateMathQuestion, calculateMathPoints } from './mathLogic';
import { createMemoryDeck, calculateMemoryScore, getPairCount } from './memoryLogic';
import {
  evaluateCricketTiming,
  evaluateDartThrow,
  evaluateTargetHit,
  stepShuttlePhysics,
  stepBasketballPhysics,
} from './arcadePhysics';
import {
  ARCADE_MAX_LEVEL,
  getBadmintonLevelConfig,
  getCricketLevelConfig,
  getDartsLevelConfig,
  getHoopsLevelConfig,
  getMathLevelConfig,
  getMemoryLevelConfig,
  getShootingLevelConfig,
} from './levels';
import { createDefaultStats, recordGameResult } from './storage';
import {
  BADMINTON_TEAMS,
  DARTS_TEAMS,
  HOOPS_TEAMS,
  IPL_TEAMS,
  SHOOTING_TEAMS,
} from '../data/sportsTeams';
import {
  advanceTournamentBracket,
  autoCompleteAuction,
  createInitialAuction,
  createTournamentBracket,
  getCurrentAuctionPlayer,
  placeUserBid,
  resolveCurrentLot,
  simulateAiAuctionStep,
} from './auctionLogic';
import { GAME_CATALOG } from '../data/gameCatalog';
import {
  buildMemoryAnswerKey,
  buildSpellBeeAnswerKey,
  buildWordleAnswerKey,
  createMathSampleSet,
} from './answerKeyLogic';
import {
  applyFootballMatchRewards,
  autoCompleteFootballAuction,
  BALL_RADIUS,
  buyFootballTransferPlayer,
  claimFootballDailyChallenge,
  createDefaultFootballSave,
  createInitialFootballAuction,
  findBestPassTargetIndex,
  getTransferCostCoins,
  PITCH_HALF_LENGTH,
  placeFootballUserBid,
  stepFootballBall,
  trainFootballPlayer,
} from './footballLogic';
import { getFootballLevelConfig } from './levels';
import { FOOTBALL_TEAMS } from '../data/sportsTeams';

test('Wordle duplicate letter handling matches standard rules', () => {
  assert.deepEqual(evaluateWordleGuess('ALLEE', 'APPLE'), [
    'correct',
    'present',
    'absent',
    'absent',
    'correct',
  ]);
  assert.deepEqual(evaluateWordleGuess('CRANE', 'CRANE'), [
    'correct',
    'correct',
    'correct',
    'correct',
    'correct',
  ]);
  assert.deepEqual(evaluateWordleGuess('SSSSS', 'STONE'), [
    'correct',
    'absent',
    'absent',
    'absent',
    'absent',
  ]);
});

test('Wordle valid guess checker and keyboard priority reducer', () => {
  assert.equal(isValidWordleGuess('crane'), true);
  assert.equal(isValidWordleGuess('ZZZZZ'), false);
  const keys = mergeKeyboardStates([
    { word: 'CRANE', states: ['present', 'absent', 'absent', 'absent', 'correct'] },
    { word: 'CARVE', states: ['correct', 'absent', 'absent', 'absent', 'correct'] },
  ]);
  assert.equal(keys['C'], 'correct');
  assert.equal(keys['R'], 'absent');
  assert.equal(keys['E'], 'correct');
});

test('Spell Bee validation, pangram bonus, and rank progression', () => {
  const puzzle = SPELL_BEE_PUZZLES[0];
  assert.equal(validateSpellBeeWord('AGE', puzzle, []).valid, false);
  assert.equal(validateSpellBeeWord('SEND', puzzle, []).valid, false);
  const pangramRes = validateSpellBeeWord('GARDENS', puzzle, []);
  assert.equal(pangramRes.valid, true);
  if (pangramRes.valid) {
    assert.equal(pangramRes.isPangram, true);
    assert.equal(pangramRes.points, 7 + 7);
  }
  assert.equal(scoreSpellBeeWord('AGED', puzzle), 1);
  const max = getSpellBeeMaxScore(puzzle);
  assert.equal(getSpellBeeRank(0, max), 'Beginner');
  assert.equal(getSpellBeeRank(max, max), 'Genius');
});

test('Math Sprint generates valid arithmetic equations across difficulties', () => {
  const q1 = generateMathQuestion('junior', 1, () => 0.2);
  assert.equal(typeof q1.answer, 'number');
  assert.ok(q1.prompt.includes('?'));
  const q2 = generateMathQuestion('master', 2, () => 0.1, 1.5);
  assert.ok(q2.prompt.includes('÷'));
  assert.equal(calculateMathPoints(0, 'junior'), 10);
  assert.equal(calculateMathPoints(6, 'master'), 50);
});

test('Memory Match creates balanced paired decks and scores efficiently', () => {
  const deck = createMemoryDeck('4x4', 'science');
  assert.equal(deck.length, getPairCount('4x4') * 2);
  const counts: Record<string, number> = {};
  for (const c of deck) {
    counts[c.symbolKey] = (counts[c.symbolKey] || 0) + 1;
  }
  for (const val of Object.values(counts)) {
    assert.equal(val, 2);
  }
  assert.ok(calculateMemoryScore(8, 10, 25) > 800);
});

test('Arcade physics, cricket timing & dartboard scoring evaluation', () => {
  assert.equal(evaluateCricketTiming(0.01).runs, 6);
  assert.equal(evaluateCricketTiming(0.09).runs, 4);
  assert.equal(evaluateCricketTiming(0.3).isWicket, true);

  assert.equal(evaluateDartThrow(0, 0).score, 50);
  assert.equal(evaluateDartThrow(0.09, 0).score, 25);
  assert.equal(evaluateDartThrow(0, 0.61).score, 60); // Triple 20!
  assert.equal(evaluateDartThrow(0, 0.95).score, 40); // Double 20!
  assert.equal(evaluateDartThrow(1.2, 0).score, 0);

  const bullseye = evaluateTargetHit(100, 100, 100, 100, 30, 50, 0);
  assert.deepEqual(bullseye, { hit: true, bullseye: true, points: 100 });
  const miss = evaluateTargetHit(200, 200, 100, 100, 30, 50, 3);
  assert.equal(miss.hit, false);

  const nextShuttle = stepShuttlePhysics({ x: 100, y: 200, vx: 500, vy: -300 }, 0.016);
  assert.ok(nextShuttle.x > 100);
  assert.ok(nextShuttle.vx < 500);

  const nextBall = stepBasketballPhysics({ x: 100, y: 300, vx: 200, vy: -400 }, 0.016);
  assert.ok(nextBall.y < 300);
  assert.ok(nextBall.vy > -400);
});

test('All 5 sports games scale monotonically across 200 clamped levels', () => {
  assert.equal(ARCADE_MAX_LEVEL, 200);
  assert.equal(getCricketLevelConfig(0).level, 1);
  assert.equal(getCricketLevelConfig(999).level, 200);

  for (let lvl = 1; lvl <= 200; lvl++) {
    const c = getCricketLevelConfig(lvl);
    const s = getShootingLevelConfig(lvl);
    const d = getDartsLevelConfig(lvl);
    const b = getBadmintonLevelConfig(lvl);
    const h = getHoopsLevelConfig(lvl);
    assert.equal(c.level, lvl);
    assert.equal(s.level, lvl);
    assert.equal(d.level, lvl);
    assert.equal(b.level, lvl);
    assert.equal(h.level, lvl);
    assert.ok(c.targetRuns >= 12 && c.totalBalls >= 12);
    assert.ok(s.goalScore >= 200 && s.spawnInterval > 0.3);
    assert.ok(d.targetScore >= 140 && d.dartCount >= 9);
    assert.ok(b.aiSpeed >= 185 && b.winPoints >= 5);
    assert.ok(h.goalPoints >= 6 && h.rimWidthScale >= 0.8);
  }

  assert.ok(getCricketLevelConfig(200).targetRuns > getCricketLevelConfig(1).targetRuns);
  assert.ok(getShootingLevelConfig(200).goalScore > getShootingLevelConfig(1).goalScore);
  assert.ok(getDartsLevelConfig(200).targetScore > getDartsLevelConfig(1).targetScore);
  assert.ok(getBadmintonLevelConfig(200).aiSpeed > getBadmintonLevelConfig(1).aiSpeed);
  assert.ok(getHoopsLevelConfig(200).goalPoints > getHoopsLevelConfig(1).goalPoints);
});

test('All 4 educational games support infinite levels cleanly', () => {
  for (const lvl of [1, 8, 25, 100, 1000, 5000]) {
    const mem = getMemoryLevelConfig(lvl);
    assert.equal(mem.level, lvl);
    assert.ok(['4x3', '4x4', '6x4'].includes(mem.preset));

    const math = getMathLevelConfig(lvl);
    assert.equal(math.level, lvl);
    const q = generateMathQuestion(math.difficulty, lvl, () => 0.4, math.operandScale);
    assert.equal(typeof q.answer, 'number');

    const wTarget = getWordleTargetForLevel(lvl);
    assert.equal(wTarget.word.length, 5);
    assert.equal(isValidWordleGuess(wTarget.word), true);

    const bee = getSpellBeePuzzleForLevel(lvl);
    assert.equal(bee.outer.length, 6);
    assert.equal(new Set([bee.center, ...bee.outer]).size, 7);
    assert.ok(bee.words.length >= 6);
    const allowed = new Set([bee.center, ...bee.outer]);
    for (const w of bee.words) {
      assert.ok(w.length >= 4);
      assert.ok(w.includes(bee.center));
      assert.ok(w.split('').every((ch) => allowed.has(ch)));
    }
  }
});

test('recordGameResult caps arcade highestLevel at 200 and allows infinite educational progression', () => {
  let store = createDefaultStats();
  store = recordGameResult(store, 'cricket', 300, true, 1, 200);
  assert.equal(store.records.cricket.highestLevel, 2);

  store = recordGameResult(store, 'darts', 450, true, 200, 200);
  assert.equal(store.records.darts.highestLevel, 200);

  store = recordGameResult(store, 'wordle', 900, true, 200, null);
  assert.equal(store.records.wordle.highestLevel, 201);
});

test('Real sports teams, IPL roster completeness, 3D Auction, and Tournament bracket', () => {
  const shortNames = new Set(IPL_TEAMS.map((t) => t.shortName));
  for (const code of ['GT', 'CSK', 'RCB', 'MI', 'RR', 'LSG', 'SRH', 'PBKS', 'DC', 'KKR']) {
    assert.ok(shortNames.has(code), `Missing IPL team ${code}`);
  }
  assert.ok(SHOOTING_TEAMS.length >= 5);
  assert.ok(DARTS_TEAMS.length >= 5);
  assert.ok(BADMINTON_TEAMS.length >= 5);
  assert.ok(HOOPS_TEAMS.length >= 5);

  let auction = createInitialAuction('gt');
  const first = getCurrentAuctionPlayer(auction);
  assert.ok(first !== null);
  const startPurse = auction.pursesCr.gt;
  assert.equal(auction.squads.gt.length, 1);

  auction = placeUserBid(auction, 0.5);
  assert.equal(auction.highestBidderTeamId, 'gt');
  const paid = auction.currentBidCr;
  auction = resolveCurrentLot(auction);
  assert.equal(auction.squads.gt.length, 2);
  assert.equal(auction.pursesCr.gt, Number((startPurse - paid).toFixed(2)));

  auction = simulateAiAuctionStep(auction, () => 0.1);
  assert.ok(auction.logs.length >= 2);

  auction = autoCompleteAuction(auction);
  assert.equal(auction.completed, true);
  assert.equal(auction.squads.gt.length, auction.maxSquadSize);

  let bracket = createTournamentBracket('darts', DARTS_TEAMS[0]);
  assert.equal(bracket.currentRound, 1);
  bracket = advanceTournamentBracket(bracket, true, 210, 180);
  assert.equal(bracket.currentRound, 2);
  bracket = advanceTournamentBracket(bracket, true, 250, 200);
  assert.equal(bracket.currentRound, 3);
  bracket = advanceTournamentBracket(bracket, true, 300, 240);
  assert.equal(bracket.champion, true);
});

test('Every game in GAME_CATALOG has a complete How to Play guide', () => {
  assert.equal(GAME_CATALOG.length, 10);
  for (const game of GAME_CATALOG) {
    assert.ok(game.howToPlay, `Missing howToPlay for ${game.id}`);
    assert.ok(game.howToPlay.objective.trim().length > 15, `Empty objective for ${game.id}`);
    assert.ok(game.howToPlay.steps.length >= 3, `Too few steps for ${game.id}`);
    for (const step of game.howToPlay.steps) {
      assert.ok(step.trim().length > 10, `Empty step in ${game.id}`);
    }
    assert.ok(game.howToPlay.controlsDesktop.trim().length > 10, `Missing desktop controls for ${game.id}`);
    assert.ok(game.howToPlay.controlsMobile.trim().length > 10, `Missing mobile controls for ${game.id}`);
    assert.ok(game.howToPlay.proTip.trim().length > 10, `Missing proTip for ${game.id}`);
  }
});

test('Educational answer key builders produce accurate solutions for all 4 edu games', () => {
  const deck = createMemoryDeck('4x4', 'science');
  const memKey = buildMemoryAnswerKey(deck, '4x4');
  assert.equal(memKey.columns, 4);
  assert.equal(memKey.cells.length, 16);
  assert.equal(memKey.pairs.length, 8);
  for (const pair of memKey.pairs) {
    assert.notEqual(pair.firstIndex, pair.secondIndex);
    assert.equal(deck[pair.firstIndex - 1].symbolKey, pair.symbolKey);
    assert.equal(deck[pair.secondIndex - 1].symbolKey, pair.symbolKey);
  }

  const mathSamples = createMathSampleSet('master', 1.25, 3);
  assert.equal(mathSamples.length, 4);
  for (const sample of mathSamples) {
    assert.equal(typeof sample.answer, 'number');
    assert.ok(sample.explanation.length > 0);
  }

  const beePuzzle = getSpellBeePuzzleForLevel(1);
  const beeKey = buildSpellBeeAnswerKey(beePuzzle, ['GARDENS', 'AGED']);
  assert.equal(beeKey.totalWords, beePuzzle.words.length);
  assert.equal(beeKey.foundCount, 2);
  assert.ok(beeKey.pangramCount >= 1);
  assert.equal(beeKey.entries[0].isPangram, true);

  const wordleKey = buildWordleAnswerKey({ word: 'CHESS', clue: 'Board game' });
  assert.equal(wordleKey.word, 'CHESS');
  assert.equal(wordleKey.uniqueCount, 4);
  assert.deepEqual(wordleKey.repeatedLetters, ['S']);
  assert.deepEqual(wordleKey.vowels, ['E']);
});

import {
  DEFAULT_MULTIPLAYER_SETTINGS,
  advanceFromInningsBreak,
  applyCricketBallOutcome,
  applyCricketTossChoice,
  createInitialCricketLiveState,
  formatOversDisplay,
  resolveCricketCoinToss,
  sanitizeDisplayName,
  sanitizeMultiplayerSettings,
  sanitizeRoomCode,
} from './multiplayerLogic';
import { RoomManager } from '../../server/roomManager';

test('Multiplayer logic sanitizes codes, names, and sport settings safely', () => {
  assert.equal(sanitizeRoomCode(' a7-k9!q2z '), 'A7K9Q2');
  assert.equal(sanitizeDisplayName('  <b>Virat</b>  ', 'Player'), 'bViratb');
  const settings = sanitizeMultiplayerSettings({
    cricketOvers: 3,
    cricketWickets: 5,
    cricketSpeed: 'blitz',
    cricketTossEnabled: true,
    badmintonWinPoints: 11,
    hoopsMovingRim: true,
  });
  assert.equal(settings.cricketOvers, 3);
  assert.equal(settings.cricketWickets, 5);
  assert.equal(settings.cricketSpeed, 'blitz');
  assert.equal(settings.badmintonWinPoints, 11);
  assert.equal(settings.hoopsMovingRim, true);
  assert.equal(formatOversDisplay(7), '1.1');

  const invalid = sanitizeMultiplayerSettings({
    cricketOvers: 99 as unknown as 1,
    shootingSeconds: 999 as unknown as 30,
  });
  assert.equal(invalid.cricketOvers, DEFAULT_MULTIPLAYER_SETTINGS.cricketOvers);
  assert.equal(invalid.shootingSeconds, DEFAULT_MULTIPLAYER_SETTINGS.shootingSeconds);
});

test('Cricket Coin Toss, Bat/Bowl election, Overs, and 2-Innings chase flow', () => {
  let state = createInitialCricketLiveState({
    ...DEFAULT_MULTIPLAYER_SETTINGS,
    cricketOvers: 1,
    cricketWickets: 2,
    cricketTossEnabled: true,
  });
  assert.equal(state.phase, 'toss_call');
  assert.equal(state.totalBalls, 6);

  // Guest calls heads, RNG lands heads (<0.5) => Guest wins toss
  state = resolveCricketCoinToss(state, 'heads', () => 0.1);
  assert.equal(state.phase, 'toss_choice');
  assert.equal(state.tossWinner, 'guest');

  // Guest elects to bowl first => Host bats first
  state = applyCricketTossChoice(state, 'guest', 'bowl');
  assert.equal(state.phase, 'innings1');
  assert.equal(state.battingRole, 'host');

  // Innings 1: 2 wickets ends innings immediately -> target = runs + 1
  state = applyCricketBallOutcome(state, 6, false, 'SIX!');
  state = applyCricketBallOutcome(state, 0, true, 'BOWLED!');
  state = applyCricketBallOutcome(state, 0, true, 'LBW!');
  assert.equal(state.phase, 'innings_break');
  assert.equal(state.innings1Runs, 6);
  assert.equal(state.targetRuns, 7);

  state = advanceFromInningsBreak(state);
  assert.equal(state.phase, 'innings2');
  assert.equal(state.battingRole, 'guest');

  // Guest chases 7 in 2 balls
  state = applyCricketBallOutcome(state, 4, false, 'FOUR!');
  state = applyCricketBallOutcome(state, 4, false, 'FOUR!');
  assert.equal(state.phase, 'complete');
  assert.equal(state.winnerRole, 'guest');
});

test('Server RoomManager enforces approval, 2-player cap, Cricket role checks, and Badminton scoring', () => {
  const rm = new RoomManager();

  const rejected = rm.createRoom('cricket', {}, { name: 'A' }, false);
  assert.equal(rejected.ok, false);

  const created = rm.createRoom(
    'cricket',
    { cricketOvers: 1, cricketWickets: 2, cricketTossEnabled: true },
    { name: 'Shubman', teamId: 'gt', playerId: 'gt-1', playerName: 'Shubman Gill' },
    true
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const code = created.room.code;
  assert.equal(code.length, 6);

  // Cannot start with only 1 player
  assert.equal(rm.startMatch(code, 'host').ok, false);

  const joined = rm.joinRoom(code.toLowerCase(), {
    name: 'Dhoni',
    teamId: 'csk',
    playerId: 'csk-1',
    playerName: 'MS Dhoni',
  });
  assert.equal(joined.ok, true);

  // 3rd player is rejected
  const third = rm.joinRoom(code, { name: 'Extra' });
  assert.equal(third.ok, false);

  // Only host can start
  assert.equal(rm.startMatch(code, 'guest').ok, false);
  const started = rm.startMatch(code, 'host');
  assert.equal(started.ok, true);

  // Toss flow
  const tossRes = rm.handleCricketTossCall(code, 'guest', 'heads');
  assert.equal(tossRes.ok, true);
  if (!tossRes.ok || !tossRes.room.cricket?.tossWinner) return;

  const winner = tossRes.room.cricket.tossWinner;
  const loser = winner === 'host' ? 'guest' : 'host';
  assert.equal(rm.handleCricketTossChoice(code, loser, 'bat').ok, false);

  const chosen = rm.handleCricketTossChoice(code, winner, 'bat');
  assert.equal(chosen.ok, true);
  if (!chosen.ok || !chosen.room.cricket) return;

  const batter = chosen.room.cricket.battingRole;
  const bowler = batter === 'host' ? 'guest' : 'host';

  // Only bowler can bowl
  assert.equal(rm.handleCricketBowl(code, batter, 'yorker').ok, false);
  const bowled = rm.handleCricketBowl(code, bowler, 'yorker');
  assert.equal(bowled.ok, true);
  assert.equal(bowled.broadcastPayload?.deliveryType, 'yorker');

  // Badminton room quick scoring test
  const bad = rm.createRoom('badminton', { badmintonWinPoints: 5 }, { name: 'Viktor' }, true);
  assert.equal(bad.ok, true);
  if (!bad.ok) return;
  rm.joinRoom(bad.room.code, { name: 'Lakshya' });
  rm.startMatch(bad.room.code, 'host');
  for (let i = 0; i < 4; i++) {
    rm.handleBadmintonPoint(bad.room.code, 'host', 'host', 6);
  }
  const winPt = rm.handleBadmintonPoint(bad.room.code, 'host', 'host', 8);
  assert.equal(winPt.ok, true);
  if (winPt.ok) {
    assert.equal(winPt.room.status, 'finished');
    assert.equal(winPt.room.winnerRole, 'host');
  }
});

test('Strike Zone AMA: 3D ball physics, goal scoring, woodwork, and pass targeting', () => {
  // Shot into right goal mouth scores for home
  const ball = { x: PITCH_HALF_LENGTH - 0.1, y: 0.9, z: 0.5, vx: 22, vy: 0, vz: 0, spinY: 0 };
  const res = stepFootballBall(ball, 0.04, 'clear');
  assert.equal(res.scoredBy, 'home');

  // Shot wide hits endline rebound instead of scoring
  const wideBall = { x: PITCH_HALF_LENGTH - 0.05, y: BALL_RADIUS, z: 7.5, vx: 18, vy: 0, vz: 0, spinY: 0 };
  const wideRes = stepFootballBall(wideBall, 0.04, 'rain');
  assert.equal(wideRes.scoredBy, null);
  assert.equal(wideRes.bouncedOut, true);

  // Pass targeting picks open teammate in pass direction
  const target = findBestPassTargetIndex({ x: 0, z: 0 }, 1, 0, [
    { index: 1, x: -6, z: 2, isGk: false },
    { index: 2, x: 8, z: 0.5, isGk: false },
    { index: 0, x: -20, z: 0, isGk: true },
  ]);
  assert.equal(target, 2);
});

test('Strike Zone AMA: 200-level progression, Career, Transfers, Training, Daily Challenges & 3D Auction', () => {
  assert.equal(FOOTBALL_TEAMS.length, 6);
  const lv1 = getFootballLevelConfig(1);
  const lv200 = getFootballLevelConfig(200);
  assert.ok(lv200.aiSpeedScale > lv1.aiSpeedScale);
  assert.ok(lv200.keeperReflex > lv1.keeperReflex);

  let save = createDefaultFootballSave('fc_rma');
  assert.equal(save.coins, 1200);
  assert.equal(save.lineupPlayerIds.length, 5);

  // Match win updates Career W/D/L, Coins, XP, and Daily Challenges
  const matchRes = applyFootballMatchRewards(save, {
    mode: 'career',
    goalsFor: 3,
    goalsAgainst: 1,
    passesCompleted: 7,
    tacklesWon: 2,
  });
  save = matchRes.save;
  assert.equal(matchRes.outcome, 'win');
  assert.equal(save.careerWins, 1);
  assert.equal(save.careerPoints, 3);
  assert.ok(save.coins > 1200);
  assert.ok(save.xp > 0);

  // Claim completed goals & wins daily challenges
  const goalsChallenge = save.dailyChallenges.find((c) => c.kind === 'goals');
  assert.ok(goalsChallenge && goalsChallenge.progress >= goalsChallenge.target);
  const coinsBeforeClaim = save.coins;
  save = claimFootballDailyChallenge(save, goalsChallenge.id);
  assert.ok(save.coins > coinsBeforeClaim);

  // Transfer market sign & player training
  const haaland = FOOTBALL_TEAMS.find((t) => t.id === 'fc_mci')!.players[0];
  const cost = getTransferCostCoins(haaland);
  const bought = buyFootballTransferPlayer(save, haaland, cost);
  assert.equal(bought.ok, true);
  save = bought.save;
  assert.ok(save.ownedPlayerIds.includes(haaland.id));

  const trained = trainFootballPlayer(save, haaland.id, 180);
  assert.equal(trained.ok, true);
  assert.equal(trained.save.playerBoosts[haaland.id], 1);

  // 3D Football Auction flow
  let auction = createInitialFootballAuction('fc_rma');
  assert.equal(auction.completed, false);
  auction = placeFootballUserBid(auction, 2);
  assert.equal(auction.highestBidderTeamId, 'fc_rma');
  auction = autoCompleteFootballAuction(auction);
  assert.equal(auction.completed, true);
  assert.ok(auction.squads['fc_rma'].length >= 5);
});

test('Server RoomManager handles Football 2P lobby creation, weather settings, and live goals', () => {
  const rm = new RoomManager();
  const settings = sanitizeMultiplayerSettings({
    ...DEFAULT_MULTIPLAYER_SETTINGS,
    footballSeconds: 120,
    footballWeather: 'snow',
    footballAiLevel: 'pro',
  });
  const created = rm.createRoom(
    'football',
    settings,
    { name: 'Kylian', teamId: 'fc_rma', playerId: 'fb_mbappe', playerName: 'Kylian Mbappé' },
    true
  );
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const code = created.room.code;
  assert.equal(created.room.settings.footballWeather, 'snow');
  assert.equal(created.room.settings.footballSeconds, 120);

  const joined = rm.joinRoom(code, {
    name: 'Erling',
    teamId: 'fc_mci',
    playerId: 'fb_haaland',
    playerName: 'Erling Haaland',
  });
  assert.equal(joined.ok, true);
  assert.equal(rm.startMatch(code, 'host').ok, true);

  const goal1 = rm.handleFootballGoal(code, 'host', 'host');
  assert.equal(goal1.ok, true);
  if (goal1.ok) {
    assert.equal(goal1.room.host.score, 1);
    assert.equal(goal1.broadcastPayload?.type, 'football:goal_event');
  }
});




