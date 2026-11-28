import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { SportsSetupPanel } from '../components/SportsSetupPanel';
import { getGameById } from '../data/gameCatalog';
import { IPL_TEAMS, getDefaultOpponentTeam, getTeamById } from '../data/sportsTeams';
import { evaluateCricketTiming, type CricketShotType } from '../logic/arcadePhysics';
import {
  advanceTournamentBracket,
  createInitialAuction,
  createTournamentBracket,
} from '../logic/auctionLogic';
import { ARCADE_MAX_LEVEL, getCricketLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import {
  DEFAULT_MULTIPLAYER_SETTINGS,
  advanceFromInningsBreak,
  applyCricketBallOutcome,
  applyCricketTossChoice,
  createInitialCricketLiveState,
  formatOversDisplay,
  resolveCricketCoinToss,
} from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { loadSavedIplSquads, saveIplSquads } from '../logic/storage';
import { CricketAuction3DModal } from '../three/CricketAuction3DModal';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
  createCricketPitchTexture,
  createDrawLoop,
  createStudioContext,
  createTurfTexture,
} from '../three/threeUtils';
import type {
  CoinSide,
  CricketAuctionState,
  CricketDeliveryType,
  CricketMatchLiveState,
  GameShellState,
  MultiplayerSettings,
  PlayerProfile,
  RunSummary,
  SportsMatchMode,
  TournamentBracket,
} from '../types/game';

interface Props {
  bestScore: number;
  highestLevel: number;
  muted: boolean;
  autostart?: boolean;
  initialRoomCode?: string;
  onToggleMute: () => void;
  onFinishRun: (score: number, won: boolean, levelPlayed: number) => void;
  onBackToHub: () => void;
}

interface BallSim3D {
  phase: 'waiting_bowl' | 'runup' | 'delivery' | 'hit_flight' | 'wicket_fall' | 'between';
  timer: number;
  deliveryDur: number;
  speedFactor: number;
  swing: number;
  bx: number;
  by: number;
  bz: number;
  bvx: number;
  bvy: number;
  bvz: number;
  batSwingTimer: number;
  batShot: CricketShotType;
  hitstop: number;
  trauma: number;
  bannerText: string;
  bannerTimer: number;
  stumpsBroken: boolean;
  bowledDelivery: boolean;
  swingOffset: number;
  aiBatterSwung: boolean;
}

export const CricketBlitzGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('cricket');
  const [matchMode, setMatchMode] = useState<SportsMatchMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [soloOvers, setSoloOvers] = useState<'auto' | 1 | 2 | 3 | 5>('auto');
  const [soloToss, setSoloToss] = useState<boolean>(true);
  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  // IPL Team, Drafted Squads & Auction State
  const [auctionState, setAuctionState] = useState<CricketAuctionState>(() => {
    const saved = loadSavedIplSquads();
    const base = createInitialAuction(saved?.selectedTeamId ?? 'gt');
    if (saved) {
      return {
        ...base,
        squads: { ...base.squads, ...saved.squads },
        pursesCr: { ...base.pursesCr, ...saved.pursesCr },
      };
    }
    return base;
  });
  const [selectedTeamId, setSelectedTeamId] = useState<string>(auctionState.userTeamId);
  const [auctionOpen, setAuctionOpen] = useState(false);

  const userTeam = getTeamById('cricket', selectedTeamId);
  const userSquad: PlayerProfile[] =
    auctionState.squads[selectedTeamId]?.length
      ? auctionState.squads[selectedTeamId]
      : userTeam.players;

  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    () => userSquad[0]?.id ?? userTeam.players[0].id
  );
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    const nextTeam = getTeamById('cricket', teamId);
    const savedSquad = auctionState.squads[teamId];
    setSelectedPlayerId((savedSquad?.[0] ?? nextTeam.players[0]).id);
    setAuctionState((prev) => {
      const next = { ...prev, userTeamId: teamId };
      saveIplSquads({
        selectedTeamId: teamId,
        squads: next.squads,
        pursesCr: next.pursesCr,
      });
      return next;
    });
  };

  const handleUpdateAuction = useCallback((next: CricketAuctionState) => {
    setAuctionState(next);
    saveIplSquads({
      selectedTeamId: next.userTeamId,
      squads: next.squads,
      pursesCr: next.pursesCr,
    });
  }, []);

  const baseLevelCfg = getCricketLevelConfig(
    matchMode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 45
        : tournament.currentRound === 2
          ? 95
          : 155
      : matchMode === 'practice'
        ? 15
        : selectedLevel
  );

  const effectiveTotalBalls =
    matchMode === 'quick' && soloOvers !== 'auto' ? soloOvers * 6 : baseLevelCfg.totalBalls;
  const effectiveTargetRuns =
    matchMode === 'quick' && soloOvers !== 'auto'
      ? Math.max(8, Math.round(soloOvers * (9 + baseLevelCfg.level * 0.08)))
      : baseLevelCfg.targetRuns;

  const levelCfg = {
    ...baseLevelCfg,
    totalBalls: effectiveTotalBalls,
    targetRuns: effectiveTargetRuns,
  };
  const levelCfgRef = useRef(levelCfg);
  levelCfgRef.current = levelCfg;

  const mpRoom = matchMode === 'multiplayer' && mp.room?.sport === 'cricket' ? mp.room : null;
  const mpRole = mp.role;

  const rivalTeam = mpRoom
    ? getTeamById(
        'cricket',
        mpRole === 'host' ? mpRoom.guest?.teamId ?? 'csk' : mpRoom.host.teamId
      )
    : matchMode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('cricket', selectedTeamId, selectedLevel)
      : getDefaultOpponentTeam('cricket', selectedTeamId, selectedLevel);

  const activeBatter =
    userSquad.find((p) => p.id === selectedPlayerId) ?? userSquad[0] ?? userTeam.players[0];
  const rivalBowler =
    rivalTeam.players.find((p) => p.role === 'Bowler') ??
    rivalTeam.players[rivalTeam.players.length - 1] ??
    rivalTeam.players[0];

  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [runs, setRuns] = useState(0);
  const [wickets, setWickets] = useState(0);
  const [ballsBowled, setBallsBowled] = useState(0);
  const [ballLog, setBallLog] = useState<string[]>([]);
  const [lastCall, setLastCall] = useState('Ready at the crease');
  const [activeBatterIdx, setActiveBatterIdx] = useState(0);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  // Solo 2-innings & Toss state (used when soloToss is active in Quick Match)
  const [soloMatchState, setSoloMatchState] = useState<CricketMatchLiveState | null>(null);
  const soloMatchStateRef = useRef<CricketMatchLiveState | null>(null);
  soloMatchStateRef.current = soloMatchState;

  const liveMatchState: CricketMatchLiveState | null = mpRoom ? mpRoom.cricket : soloMatchState;
  const liveMatchStateRef = useRef<CricketMatchLiveState | null>(null);
  liveMatchStateRef.current = liveMatchState;

  const isMpMode = matchMode === 'multiplayer' && mpRoom !== null;
  const userIsBatting: boolean = mpRoom
    ? (mpRoom.cricket?.battingRole ?? 'host') === mpRole
    : soloMatchState
      ? soloMatchState.battingRole === 'host'
      : true;
  const userIsBattingRef = useRef(userIsBatting);
  userIsBattingRef.current = userIsBatting;

  const mountRef = useRef<HTMLDivElement | null>(null);
  const shellStateRef = useRef<GameShellState>(shellState);
  shellStateRef.current = shellState;
  const matchModeRef = useRef(matchMode);
  matchModeRef.current = matchMode;
  const tournamentRef = useRef(tournament);
  tournamentRef.current = tournament;
  const mpRef = useRef(mp);
  mpRef.current = mp;
  const mpRoomRef = useRef(mpRoom);
  mpRoomRef.current = mpRoom;

  const squadRef = useRef(userSquad);
  squadRef.current = userSquad;

  const currentBatterInCrease =
    userSquad[
      (userSquad.findIndex((p) => p.id === activeBatter.id) + activeBatterIdx) % userSquad.length
    ] ?? activeBatter;

  const rosterVisualRef = useRef({
    batTeamPrimary: userTeam.primaryColor,
    batTeamSecondary: userTeam.secondaryColor,
    batSkin: currentBatterInCrease.skinTone,
    batHair: currentBatterInCrease.hairColor,
    bowlTeamPrimary: rivalTeam.primaryColor,
    bowlTeamSecondary: rivalTeam.secondaryColor,
    bowlSkin: rivalBowler.skinTone,
    bowlHair: rivalBowler.hairColor,
    batterPower: currentBatterInCrease.powerStat,
    batterPrecision: currentBatterInCrease.precisionStat,
  });

  // Dynamically orient team jerseys based on who is currently batting vs bowling
  const battingTeamObj = userIsBatting ? userTeam : rivalTeam;
  const bowlingTeamObj = userIsBatting ? rivalTeam : userTeam;
  const battingPlayerObj = userIsBatting ? currentBatterInCrease : rivalTeam.players[0];
  const bowlingPlayerObj = userIsBatting ? rivalBowler : activeBatter;
  const battingDisplayName = mpRoom
    ? liveMatchState?.battingRole === 'host'
      ? mpRoom.host.playerName
      : mpRoom.guest?.playerName ?? battingPlayerObj.name
    : battingPlayerObj.name;

  rosterVisualRef.current = {
    batTeamPrimary: battingTeamObj.primaryColor,
    batTeamSecondary: battingTeamObj.secondaryColor,
    batSkin: battingPlayerObj.skinTone,
    batHair: battingPlayerObj.hairColor,
    bowlTeamPrimary: bowlingTeamObj.primaryColor,
    bowlTeamSecondary: bowlingTeamObj.secondaryColor,
    bowlSkin: bowlingPlayerObj.skinTone,
    bowlHair: bowlingPlayerObj.hairColor,
    batterPower: battingPlayerObj.powerStat,
    batterPrecision: battingPlayerObj.precisionStat,
  };

  const scoreStateRef = useRef({ runs: 0, wickets: 0, balls: 0, ended: false });
  const simRef = useRef<BallSim3D>({
    phase: 'runup',
    timer: 0,
    deliveryDur: 1.05,
    speedFactor: 1,
    swing: 0,
    bx: 0,
    by: 1.4,
    bz: -9.5,
    bvx: 0,
    bvy: 0,
    bvz: 0,
    batSwingTimer: 0,
    batShot: 'straight',
    hitstop: 0,
    trauma: 0,
    bannerText: '',
    bannerTimer: 0,
    stumpsBroken: false,
    bowledDelivery: false,
    swingOffset: 0,
    aiBatterSwung: false,
  });

  const resetSimBall = useCallback((waitForBowlerClick: boolean, speedScale = 1) => {
    simRef.current = {
      phase: waitForBowlerClick ? 'waiting_bowl' : 'runup',
      timer: 0,
      deliveryDur: 1.05 / speedScale,
      speedFactor: speedScale,
      swing: 0,
      bx: 0.25,
      by: 1.85,
      bz: -14,
      bvx: 0,
      bvy: 0,
      bvz: 0,
      batSwingTimer: 0,
      batShot: 'straight',
      hitstop: 0,
      trauma: 0,
      bannerText: '',
      bannerTimer: 0,
      stumpsBroken: false,
      bowledDelivery: false,
      swingOffset: 0,
      aiBatterSwung: false,
    };
  }, []);

  const resetMatch = useCallback(
    (overrideMode = matchModeRef.current) => {
      const cfg = levelCfgRef.current;
      scoreStateRef.current = { runs: 0, wickets: 0, balls: 0, ended: false };
      const useToss = overrideMode === 'quick' && soloToss && !autostart;
      if (useToss) {
        const initOvers = soloOvers === 'auto' ? (Math.max(1, Math.round(cfg.totalBalls / 6)) as 1 | 2 | 3 | 5) : soloOvers;
        const clampedOvers = ([1, 2, 3, 5].includes(initOvers) ? initOvers : 2) as 1 | 2 | 3 | 5;
        const initLive = createInitialCricketLiveState({
          ...DEFAULT_MULTIPLAYER_SETTINGS,
          cricketOvers: clampedOvers,
          cricketWickets: Math.min(10, Math.max(2, cfg.maxWickets)) as 2 | 3 | 5 | 10,
          cricketTossEnabled: true,
        });
        initLive.tossCaller = 'host';
        setSoloMatchState(initLive);
        resetSimBall(true, cfg.speedScale);
      } else {
        setSoloMatchState(null);
        resetSimBall(false, cfg.speedScale);
      }
      setRuns(0);
      setWickets(0);
      setBallsBowled(0);
      setBallLog([]);
      setActiveBatterIdx(0);
      setLastCall(
        useToss
          ? 'Coin Toss: Call Heads or Tails!'
          : overrideMode === 'practice'
            ? 'Practice Nets Ready — Swing Anytime!'
            : `Chase ${cfg.targetRuns} runs!`
      );
      setSummary(null);
    },
    [autostart, resetSimBall, soloOvers, soloToss]
  );

  const finishSoloOrTournamentMatch = useCallback(
    (won: boolean, finalRuns: number, finalWickets: number, finalBalls: number, customSubline?: string) => {
      if (scoreStateRef.current.ended) return;
      scoreStateRef.current.ended = true;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;

      if (won) sound.playWin();
      else sound.playLose();

      const totalScore = finalRuns * 25 + (won ? 200 : 0);

      if (mode === 'tournament' && tournamentRef.current) {
        const updatedBracket = advanceTournamentBracket(
          tournamentRef.current,
          won,
          finalRuns,
          cfg.targetRuns
        );
        setTournament(updatedBracket);
        onFinishRun(totalScore, won, cfg.level);
        const currMatch = updatedBracket.matches[tournamentRef.current.currentRound - 1];

        setSummary({
          won,
          headline: updatedBracket.champion
            ? `${userTeam.shortName} Win the IPL Trophy!`
            : won
              ? `${currMatch.roundName} Won!`
              : `Knocked Out in ${currMatch.roundName}`,
          subline: updatedBracket.champion
            ? `${userTeam.name} defeated ${rivalTeam.name} in the Final!`
            : won
              ? `${userTeam.shortName} chased ${cfg.targetRuns} vs ${rivalTeam.name}. Next up: Round ${updatedBracket.currentRound}!`
              : `${rivalTeam.name} defended ${cfg.targetRuns} (${finalRuns}/${finalWickets}).`,
          score: totalScore,
          canAdvanceLevel: won && !updatedBracket.champion,
          nextLevelLabel: `Play Round ${updatedBracket.currentRound}`,
          stats: [
            { label: 'Score', value: `${finalRuns}/${finalWickets}` },
            { label: 'Target', value: cfg.targetRuns },
            { label: 'Team', value: userTeam.shortName },
          ],
        });
        setShellState('gameover');
        return;
      }

      onFinishRun(totalScore, won, cfg.level);
      const canNext = mode === 'quick' && won && cfg.level < ARCADE_MAX_LEVEL;
      setSummary({
        won,
        headline:
          mode === 'practice'
            ? 'Practice Session Complete'
            : won
              ? `Level ${cfg.level} Victory!`
              : 'Match Lost',
        subline:
          customSubline ??
          (mode === 'practice'
            ? `${userTeam.shortName} scored ${finalRuns} runs in open training.`
            : won
              ? `${userTeam.shortName} chased ${cfg.targetRuns} runs in ${finalBalls} balls!`
              : `${userTeam.shortName} finished ${finalRuns}/${finalWickets} chasing ${cfg.targetRuns}.`),
        score: totalScore,
        canAdvanceLevel: canNext,
        nextLevelLabel: canNext ? `Level ${cfg.level + 1}` : undefined,
        stats: [
          { label: 'Runs', value: `${finalRuns}/${finalWickets}` },
          { label: 'Target', value: soloMatchStateRef.current?.targetRuns ?? (mode === 'practice' ? 'Practice' : cfg.targetRuns) },
          { label: 'Overs', value: formatOversDisplay(finalBalls) },
        ],
      });
      setShellState('gameover');
    },
    [onFinishRun, rivalTeam.name, rivalTeam.shortName, userTeam.name, userTeam.shortName]
  );

  // Sync Multiplayer Room transitions (playing / toss / complete / rematch)
  const prevMpPhaseRef = useRef<string>('');
  useEffect(() => {
    if (matchMode !== 'multiplayer' || !mpRoom || !mpRoom.cricket) return;
    const c = mpRoom.cricket;

    if (mpRoom.status === 'playing' && shellState !== 'playing') {
      scoreStateRef.current.ended = false;
      const speedScale =
        mpRoom.settings.cricketSpeed === 'blitz'
          ? 1.25
          : mpRoom.settings.cricketSpeed === 'casual'
            ? 0.85
            : 1.02;
      resetSimBall(true, speedScale);
      setShellState('playing');
    }

    if (prevMpPhaseRef.current !== c.phase) {
      prevMpPhaseRef.current = c.phase;
      if (c.phase === 'innings1' || c.phase === 'innings2') {
        const speedScale =
          mpRoom.settings.cricketSpeed === 'blitz'
            ? 1.25
            : mpRoom.settings.cricketSpeed === 'casual'
              ? 0.85
              : 1.02;
        resetSimBall(true, speedScale);
      }
    }

    setRuns(c.runs);
    setWickets(c.wickets);
    setBallsBowled(c.balls);
    setBallLog(c.ballLog);
    setLastCall(c.lastEventText);

    if (c.phase === 'complete' && !scoreStateRef.current.ended) {
      scoreStateRef.current.ended = true;
      const didWin = c.winnerRole === mpRole;
      const isTie = c.winnerRole === 'tie';
      if (didWin) sound.playWin();
      else sound.playLose();

      const myScore = mpRole === 'host' ? mpRoom.host.score : mpRoom.guest?.score ?? 0;
      const oppScore = mpRole === 'host' ? mpRoom.guest?.score ?? 0 : mpRoom.host.score;
      onFinishRun(myScore * 25 + (didWin ? 200 : 0), didWin, selectedLevel);

      setSummary({
        won: didWin,
        headline: isTie ? 'Match Tied!' : didWin ? 'Online Victory!' : 'Opponent Won!',
        subline: c.lastEventText,
        score: myScore,
        stats: [
          { label: 'Your Runs', value: myScore },
          { label: 'Rival Runs', value: oppScore },
          { label: 'Overs', value: `${mpRoom.settings.cricketOvers}.0` },
        ],
      });
      setShellState('gameover');
    }
  }, [matchMode, mpRoom, mpRole, onFinishRun, resetSimBall, selectedLevel, shellState]);

  // Listen to WebSocket live deliveries from bowler
  useEffect(() => {
    return mp.subscribeEvents((ev) => {
      if (ev.type !== 'cricket:delivery') return;
      const sim = simRef.current;
      sim.phase = 'runup';
      sim.timer = 0;
      sim.speedFactor = ev.speedMult;
      sim.deliveryDur = 1.08 / ev.speedMult;
      sim.swingOffset = ev.swingDir * 0.28;
      sim.bowledDelivery = false;
      sim.stumpsBroken = false;
      sim.aiBatterSwung = false;
      sound.playTick();
    });
  }, [mp]);

  const applySoloBallAndCheck = useCallback(
    (runsScored: number, isWicket: boolean, callout: string) => {
      const solo = soloMatchStateRef.current;
      if (solo) {
        const next = applyCricketBallOutcome(solo, runsScored, isWicket, callout);
        setSoloMatchState(next);
        setRuns(next.runs);
        setWickets(next.wickets);
        setBallsBowled(next.balls);
        setBallLog(next.ballLog);
        setLastCall(next.lastEventText);
        if (next.phase === 'complete') {
          const userWon = next.winnerRole === 'host';
          const userRuns = next.firstBatter === 'host' ? next.innings1Runs : next.runs;
          const userWkts = next.firstBatter === 'host' ? next.innings1Wickets : next.wickets;
          const userBalls = next.firstBatter === 'host' ? next.innings1Balls : next.balls;
          window.setTimeout(
            () => finishSoloOrTournamentMatch(userWon, userRuns, userWkts, userBalls, next.lastEventText),
            850
          );
        }
        return;
      }

      // Classic single-innings level/tournament/practice flow
      const mode = matchModeRef.current;
      const cfg = levelCfgRef.current;
      if (isWicket) {
        if (mode !== 'practice') {
          scoreStateRef.current.wickets += 1;
          setActiveBatterIdx((i) => i + 1);
        }
      } else {
        scoreStateRef.current.runs += runsScored;
      }
      scoreStateRef.current.balls += 1;
      setRuns(scoreStateRef.current.runs);
      setWickets(scoreStateRef.current.wickets);
      setBallsBowled(scoreStateRef.current.balls);
      setBallLog((prev) => [...prev.slice(-11), isWicket ? 'W' : runsScored === 0 ? '·' : String(runsScored)]);
      setLastCall(callout);

      if (mode !== 'practice') {
        const { runs: r, wickets: w, balls: b } = scoreStateRef.current;
        if (r >= cfg.targetRuns) {
          window.setTimeout(() => finishSoloOrTournamentMatch(true, r, w, b), 850);
        } else if (w >= cfg.maxWickets || b >= cfg.totalBalls) {
          window.setTimeout(() => finishSoloOrTournamentMatch(false, r, w, b), 850);
        }
      }
    },
    [finishSoloOrTournamentMatch]
  );

  // Trigger a delivery when user is Bowling (Solo or Multiplayer)
  const triggerBowlDelivery = useCallback((deliveryType: CricketDeliveryType) => {
    if (shellStateRef.current !== 'playing') return;
    if (userIsBattingRef.current) return;
    const live = liveMatchStateRef.current;
    if (live && live.phase !== 'innings1' && live.phase !== 'innings2') return;
    const sim = simRef.current;
    if (sim.phase !== 'waiting_bowl' && sim.phase !== 'between') return;

    if (matchModeRef.current === 'multiplayer' && mpRoomRef.current) {
      mpRef.current.sendAction({ type: 'cricket:bowl', deliveryType });
      setLastCall(`Bowling ${deliveryType.toUpperCase()}...`);
      return;
    }

    const cfg = levelCfgRef.current;
    const speedMult =
      (deliveryType === 'yorker' ? 1.15 : deliveryType === 'bouncer' ? 1.05 : 0.96) * cfg.speedScale;
    sim.phase = 'runup';
    sim.timer = 0;
    sim.speedFactor = speedMult;
    sim.deliveryDur = 1.08 / speedMult;
    sim.swingOffset =
      deliveryType === 'swing' ? (Math.random() < 0.5 ? -0.32 : 0.32) : (Math.random() - 0.5) * 0.14;
    sim.bowledDelivery = false;
    sim.stumpsBroken = false;
    sim.aiBatterSwung = false;
    setLastCall(`${activeBatter.name} bowls a ${deliveryType}!`);
    sound.playTick();
  }, [activeBatter.name]);

  const swingBat = useCallback(
    (shot: CricketShotType) => {
      if (shellStateRef.current !== 'playing') return;
      if (!userIsBattingRef.current) return;
      const live = liveMatchStateRef.current;
      if (live && live.phase !== 'innings1' && live.phase !== 'innings2') return;

      const sim = simRef.current;
      if (sim.phase !== 'delivery' || sim.batSwingTimer > 0) return;

      sim.batSwingTimer = 0.38;
      sim.batShot = shot;

      const idealTime = sim.deliveryDur * 0.88;
      const rawDelta = sim.timer - idealTime;
      const adjustedDelta = rawDelta / rosterVisualRef.current.batterPrecision;
      const outcome = evaluateCricketTiming(adjustedDelta, sim.speedFactor);

      if (outcome.isWicket) {
        sim.phase = 'wicket_fall';
        sim.timer = 0;
        sim.stumpsBroken = true;
        sim.trauma = 0.85;
        sim.hitstop = 0.08;
        sim.bannerText = 'CLEAN BOWLED!';
        sim.bannerTimer = 1.3;
        sound.playMiss();
      } else {
        const awardedRuns = outcome.runs;
        sim.phase = 'hit_flight';
        sim.timer = 0;
        sim.hitstop = awardedRuns >= 4 ? 0.065 : 0.03;
        sim.trauma = awardedRuns === 6 ? 0.65 : awardedRuns === 4 ? 0.4 : 0.15;
        sim.bannerText = outcome.label;
        sim.bannerTimer = 1.25;

        const dirX = shot === 'pull' ? -1 : shot === 'drive' ? 1 : 0.12;
        if (awardedRuns === 6) {
          sim.bvx = dirX * 14;
          sim.bvy = 14.5;
          sim.bvz = -24;
          sound.playWin();
        } else if (awardedRuns === 4) {
          sim.bvx = dirX * 13;
          sim.bvy = 5.5;
          sim.bvz = -22;
          sound.playHit();
        } else if (awardedRuns > 0) {
          sim.bvx = dirX * 6;
          sim.bvy = 6.5;
          sim.bvz = -11;
          sound.playHit();
        } else {
          sim.bvx = dirX * 2.5;
          sim.bvy = 2.5;
          sim.bvz = -5;
          sound.playClick();
        }
      }

      const callout = `${currentBatterInCrease.name}: ${outcome.label}`;
      if (matchModeRef.current === 'multiplayer' && mpRoomRef.current) {
        mpRef.current.sendAction({
          type: 'cricket:ball_result',
          runs: outcome.runs,
          isWicket: outcome.isWicket,
          callout,
        });
      } else {
        applySoloBallAndCheck(outcome.runs, outcome.isWicket, callout);
      }
    },
    [applySoloBallAndCheck, currentBatterInCrease.name]
  );

  // Keyboard shortcuts for Batting (A/S/Space/D) or Bowling (A/S/Space/D)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellStateRef.current !== 'playing') return;
      const live = liveMatchStateRef.current;
      if (live && live.phase !== 'innings1' && live.phase !== 'innings2') return;

      if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        e.preventDefault();
        if (userIsBattingRef.current) swingBat('pull');
        else triggerBowlDelivery('yorker');
      } else if (e.key === 's' || e.key === 'S' || e.key === ' ' || e.key === 'ArrowUp') {
        e.preventDefault();
        if (userIsBattingRef.current) swingBat('straight');
        else triggerBowlDelivery('swing');
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        e.preventDefault();
        if (userIsBattingRef.current) swingBat('drive');
        else triggerBowlDelivery('bouncer');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [swingBat, triggerBowlDelivery]);

  // 3D Stadium Scene Mount & Render Loop
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x1e3a5f,
      fogNear: 38,
      fogFar: 110,
      fov: 44,
      testId: 'cricket-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;
    camera.position.set(0, 3.4, 13.8);
    camera.lookAt(0, 1.15, -2.5);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [16, 26, 12],
      keyColor: 0xfff3d6,
      keyIntensity: 2.5,
      skyColor: 0x93c5fd,
      groundColor: 0x14532d,
      hemiIntensity: 1.1,
      shadowBounds: 22,
    });

    const turfTex = createTurfTexture(maxAnisotropy);
    const outfield = new THREE.Mesh(
      new THREE.CircleGeometry(65, 48),
      new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.9, metalness: 0.02 })
    );
    outfield.rotation.x = -Math.PI / 2;
    outfield.receiveShadow = true;
    scene.add(outfield);

    const pitchTex = createCricketPitchTexture(maxAnisotropy);
    const pitch = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 21),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.85, metalness: 0.02 })
    );
    pitch.rotation.x = -Math.PI / 2;
    pitch.position.set(0, 0.025, -1.5);
    pitch.receiveShadow = true;
    scene.add(pitch);

    const boundary = new THREE.Mesh(
      new THREE.TorusGeometry(28, 0.16, 8, 64),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    boundary.rotation.x = Math.PI / 2;
    boundary.position.y = 0.14;
    scene.add(boundary);

    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const tier1 = new THREE.Mesh(
      new THREE.CylinderGeometry(36, 31, 4.5, 40, 1, true),
      standMat
    );
    tier1.position.y = 2.25;
    tier1.material.side = THREE.DoubleSide;
    scene.add(tier1);

    const towerMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.35 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 1.5,
    });
    for (let i = 0; i < 4; i++) {
      const ang = Math.PI / 4 + (i * Math.PI) / 2;
      const tx = Math.cos(ang) * 34;
      const tz = Math.sin(ang) * 34;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 11.2, 10), towerMat);
      pole.position.set(tx, 5.6, tz);
      const head = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.8, 0.5), bulbMat);
      head.position.set(tx, 11.4, tz);
      head.lookAt(0, 0, 0);
      scene.add(pole, head);
    }

    const stumpMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
    const batterStumps: THREE.Mesh[] = [];
    for (const sx of [-0.14, 0, 0.14]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 10), stumpMat);
      s.position.set(sx, 0.39, 8.2);
      s.castShadow = true;
      scene.add(s);
      batterStumps.push(s);
    }
    const bails = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.04), stumpMat);
    bails.position.set(0, 0.8, 8.2);
    scene.add(bails);

    for (const sx of [-0.14, 0, 0.14]) {
      const s = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.78, 10), stumpMat);
      s.position.set(sx, 0.39, -10.5);
      scene.add(s);
    }

    const batter: AthleteRig = createAthleteCharacter({
      primaryColor: rosterVisualRef.current.batTeamPrimary,
      secondaryColor: rosterVisualRef.current.batTeamSecondary,
      skinTone: rosterVisualRef.current.batSkin,
      hairColor: rosterVisualRef.current.batHair,
      gear: 'cricket_bat',
      headwear: 'helmet',
      withCricketPads: true,
      scale: 1.05,
    });
    batter.group.position.set(-0.55, 0, 7.45);
    batter.group.rotation.y = Math.PI * 0.42;
    scene.add(batter.group);

    const bowler: AthleteRig = createAthleteCharacter({
      primaryColor: rosterVisualRef.current.bowlTeamPrimary,
      secondaryColor: rosterVisualRef.current.bowlTeamSecondary,
      skinTone: rosterVisualRef.current.bowlSkin,
      hairColor: rosterVisualRef.current.bowlHair,
      gear: 'cricket_ball',
      headwear: 'cap',
      scale: 1.05,
    });
    bowler.group.position.set(0.35, 0, -14);
    scene.add(bowler.group);

    const fielder1 = createAthleteCharacter({
      primaryColor: rosterVisualRef.current.bowlTeamPrimary,
      secondaryColor: rosterVisualRef.current.bowlTeamSecondary,
      gear: 'none',
      headwear: 'cap',
      scale: 0.98,
    });
    fielder1.group.position.set(-11, 0, -6);
    fielder1.group.rotation.y = 0.5;
    const fielder2 = createAthleteCharacter({
      primaryColor: rosterVisualRef.current.bowlTeamPrimary,
      secondaryColor: rosterVisualRef.current.bowlTeamSecondary,
      gear: 'none',
      headwear: 'cap',
      scale: 0.98,
    });
    fielder2.group.position.set(11, 0, -4);
    fielder2.group.rotation.y = -0.5;
    scene.add(fielder1.group, fielder2.group);

    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.28, metalness: 0.12 })
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.22, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45, depthWrite: false })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.04;
    scene.add(ballShadow);

    const timingRing = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.56, 28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    timingRing.rotation.x = -Math.PI / 2;
    timingRing.position.set(0, 0.045, 6.2);
    scene.add(timingRing);

    const _camGoal = new THREE.Vector3(0, 3.4, 13.8);
    const _lookGoal = new THREE.Vector3(0, 1.15, -2.5);
    let lastTeamSync = '';

    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const rv = rosterVisualRef.current;
      const key = `${rv.batTeamPrimary}|${rv.batSkin}|${rv.bowlTeamPrimary}|${rv.bowlSkin}`;
      if (key !== lastTeamSync) {
        lastTeamSync = key;
        batter.setColors(rv.batTeamPrimary, rv.batTeamSecondary, rv.batSkin, rv.batHair);
        bowler.setColors(rv.bowlTeamPrimary, rv.bowlTeamSecondary, rv.bowlSkin, rv.bowlHair);
        fielder1.setColors(rv.bowlTeamPrimary, rv.bowlTeamSecondary);
        fielder2.setColors(rv.bowlTeamPrimary, rv.bowlTeamSecondary);
      }

      const sim = simRef.current;
      const cfg = levelCfgRef.current;
      const live = liveMatchStateRef.current;
      const inPauseOverlay =
        live !== null &&
        (live.phase === 'toss_call' ||
          live.phase === 'toss_choice' ||
          live.phase === 'innings_break' ||
          live.phase === 'complete');

      if (shellStateRef.current === 'playing' && !inPauseOverlay) {
        if (sim.hitstop > 0) {
          sim.hitstop = Math.max(0, sim.hitstop - dt);
        } else {
          sim.timer += dt;
          if (sim.bannerTimer > 0) sim.bannerTimer = Math.max(0, sim.bannerTimer - dt);
          if (sim.batSwingTimer > 0) sim.batSwingTimer = Math.max(0, sim.batSwingTimer - dt);
          if (sim.trauma > 0) sim.trauma = Math.max(0, sim.trauma - dt * 1.9);

          if (sim.phase === 'waiting_bowl') {
            bowler.group.position.z = THREE.MathUtils.damp(bowler.group.position.z, -14.2, 8, dt);
            bowler.leftLeg.rotation.x = THREE.MathUtils.damp(bowler.leftLeg.rotation.x, 0, 8, dt);
            bowler.rightLeg.rotation.x = THREE.MathUtils.damp(bowler.rightLeg.rotation.x, 0, 8, dt);
            bowler.rightArm.rotation.x = THREE.MathUtils.damp(bowler.rightArm.rotation.x, -0.35, 8, dt);
            sim.bx = 0.25;
            sim.by = 1.85;
            sim.bz = bowler.group.position.z + 0.35;
          } else if (sim.phase === 'runup') {
            const p = Math.min(1, sim.timer / 0.72);
            bowler.group.position.z = THREE.MathUtils.lerp(-14.2, -9.8, p);
            bowler.leftLeg.rotation.x = Math.sin(elapsed * 16) * 0.55;
            bowler.rightLeg.rotation.x = -Math.sin(elapsed * 16) * 0.55;
            bowler.rightArm.rotation.x = -p * 2.4;
            sim.bx = 0.25;
            sim.by = 1.85;
            sim.bz = bowler.group.position.z + 0.35;

            if (sim.timer >= 0.72) {
              sim.phase = 'delivery';
              sim.timer = 0;
              if (matchModeRef.current !== 'multiplayer') {
                const speedScale = cfg.speedScale * (0.94 + Math.random() * 0.14);
                sim.speedFactor = speedScale;
                sim.deliveryDur = 1.12 / speedScale;
                sim.swingOffset = ((Math.random() - 0.5) * 2 * cfg.swingMax) / 100;
              }
              sim.bowledDelivery = false;
              sim.aiBatterSwung = false;
              sound.playTick();
            }
          } else if (sim.phase === 'delivery') {
            const t = sim.timer / sim.deliveryDur;
            sim.bz = THREE.MathUtils.lerp(-9.6, 8.2, Math.min(1.08, t));
            sim.bx = 0.22 * (1 - t) + Math.sin(t * Math.PI) * sim.swingOffset;
            if (t < 0.62) {
              const u = t / 0.62;
              sim.by = 1.9 * (1 - u) + 0.14 * u;
            } else {
              const u = (t - 0.62) / 0.38;
              sim.by = 0.14 + Math.sin(Math.min(1, u) * Math.PI * 0.75) * 0.85;
            }

            bowler.leftLeg.rotation.x = THREE.MathUtils.damp(bowler.leftLeg.rotation.x, 0, 8, dt);
            bowler.rightLeg.rotation.x = THREE.MathUtils.damp(bowler.rightLeg.rotation.x, 0, 8, dt);
            bowler.rightArm.rotation.x = THREE.MathUtils.damp(bowler.rightArm.rotation.x, 0.3, 8, dt);

            // Solo AI Batter auto-swing when user is bowling!
            if (
              matchModeRef.current !== 'multiplayer' &&
              !userIsBattingRef.current &&
              !sim.aiBatterSwung &&
              t >= 0.86
            ) {
              sim.aiBatterSwung = true;
              sim.batSwingTimer = 0.38;
              const shots: CricketShotType[] = ['pull', 'straight', 'drive'];
              sim.batShot = shots[Math.floor(Math.random() * shots.length)];
              const aiErr = (Math.random() - 0.5) * (0.28 / sim.speedFactor);
              const aiOutcome = evaluateCricketTiming(aiErr, sim.speedFactor);

              if (aiOutcome.isWicket) {
                sim.phase = 'wicket_fall';
                sim.timer = 0;
                sim.stumpsBroken = true;
                sim.trauma = 0.8;
                sound.playWin();
                applySoloBallAndCheck(0, true, `GOT HIM! ${aiOutcome.label}`);
              } else {
                sim.phase = 'hit_flight';
                sim.timer = 0;
                const dirX = sim.batShot === 'pull' ? -1 : sim.batShot === 'drive' ? 1 : 0.12;
                sim.bvx = dirX * (aiOutcome.runs >= 4 ? 13 : 5);
                sim.bvy = aiOutcome.runs === 6 ? 14 : 6;
                sim.bvz = aiOutcome.runs >= 4 ? -22 : -10;
                sound.playHit();
                applySoloBallAndCheck(aiOutcome.runs, false, `AI Batter: ${aiOutcome.label}`);
              }
              return;
            }

            // Missed ball -> Clean Bowled (only active batter client reports in MP)
            if (t >= 1.0 && !sim.bowledDelivery) {
              sim.bowledDelivery = true;
              sim.phase = 'wicket_fall';
              sim.timer = 0;
              sim.stumpsBroken = true;
              sim.trauma = 0.75;
              sim.bannerText = 'CLEAN BOWLED!';
              sim.bannerTimer = 1.3;
              sound.playMiss();

              if (matchModeRef.current === 'multiplayer' && mpRoomRef.current) {
                if (userIsBattingRef.current) {
                  mpRef.current.sendAction({
                    type: 'cricket:ball_result',
                    runs: 0,
                    isWicket: true,
                    callout: 'CLEAN BOWLED!',
                  });
                }
              } else {
                applySoloBallAndCheck(0, true, `${currentBatterInCrease.name}: CLEAN BOWLED!`);
              }
            }
          } else if (sim.phase === 'hit_flight') {
            sim.bx += sim.bvx * dt;
            sim.by += sim.bvy * dt;
            sim.bz += sim.bvz * dt;
            sim.bvy -= 18 * dt;
            if (sim.by <= 0.12) {
              sim.by = 0.12;
              sim.bvy = Math.abs(sim.bvy) * 0.45;
              sim.bvx *= 0.82;
              sim.bvz *= 0.82;
            }
            if (sim.timer >= 1.3) {
              sim.phase = 'between';
              sim.timer = 0;
            }
          } else if (sim.phase === 'wicket_fall') {
            sim.bz += 4.5 * dt;
            sim.by = Math.max(0.12, sim.by - 2 * dt);
            if (sim.timer >= 1.05) {
              sim.phase = 'between';
              sim.timer = 0;
              sim.stumpsBroken = false;
            }
          } else if (sim.phase === 'between') {
            if (sim.timer >= 0.4 && !scoreStateRef.current.ended) {
              if (matchModeRef.current === 'multiplayer' || !userIsBattingRef.current) {
                sim.phase = 'waiting_bowl';
              } else {
                sim.phase = 'runup';
              }
              sim.timer = 0;
              sim.stumpsBroken = false;
            }
          }
        }
      }

      if (sim.batSwingTimer > 0) {
        const swingProg = 1 - sim.batSwingTimer / 0.38;
        const angle = Math.sin(swingProg * Math.PI) * 1.9;
        const shotYaw = sim.batShot === 'pull' ? 0.65 : sim.batShot === 'drive' ? -0.65 : 0;
        batter.torso.rotation.y = THREE.MathUtils.damp(batter.torso.rotation.y, shotYaw, 16, dt);
        batter.rightArm.rotation.x = -0.7 - angle;
        batter.leftArm.rotation.x = -0.6 - angle * 0.85;
      } else {
        batter.torso.rotation.y = THREE.MathUtils.damp(batter.torso.rotation.y, 0, 10, dt);
        batter.rightArm.rotation.x = THREE.MathUtils.damp(
          batter.rightArm.rotation.x,
          -0.45 + Math.sin(elapsed * 3) * 0.05,
          10,
          dt
        );
        batter.leftArm.rotation.x = THREE.MathUtils.damp(batter.leftArm.rotation.x, -0.35, 10, dt);
      }

      if (sim.stumpsBroken) {
        batterStumps[0].rotation.z = THREE.MathUtils.damp(batterStumps[0].rotation.z, 0.75, 14, dt);
        batterStumps[2].rotation.z = THREE.MathUtils.damp(batterStumps[2].rotation.z, -0.85, 14, dt);
        bails.position.y = THREE.MathUtils.damp(bails.position.y, 1.35, 8, dt);
      } else {
        batterStumps.forEach((s) => {
          s.rotation.z = THREE.MathUtils.damp(s.rotation.z, 0, 12, dt);
        });
        bails.position.y = THREE.MathUtils.damp(bails.position.y, 0.8, 12, dt);
      }

      ballMesh.position.set(sim.bx, sim.by, sim.bz);
      ballShadow.position.set(sim.bx, 0.04, sim.bz);
      const shadowScale = Math.max(0.35, 1 - sim.by * 0.08);
      ballShadow.scale.setScalar(shadowScale);

      const inZone = sim.phase === 'delivery' && Math.abs(sim.bz - 6.2) < 1.8;
      (timingRing.material as THREE.MeshBasicMaterial).color.setHex(inZone ? 0x22c55e : 0xfacc15);

      if (sim.phase === 'hit_flight') {
        _camGoal.set(sim.bx * 0.25, 4.2, 13.8);
        _lookGoal.set(sim.bx * 0.45, Math.max(1.0, sim.by * 0.5), sim.bz * 0.55);
      } else {
        _camGoal.set(0, 3.35, 13.6);
        _lookGoal.set(0, 1.15, -2.5);
      }
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camGoal.x, 5, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camGoal.y, 5, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camGoal.z, 5, dt);
      if (sim.trauma > 0) {
        const shake = sim.trauma * sim.trauma * 0.22;
        camera.position.x += (Math.random() - 0.5) * shake;
        camera.position.y += (Math.random() - 0.5) * shake;
      }
      camera.lookAt(_lookGoal);
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, [applySoloBallAndCheck, currentBatterInCrease.name]);

  const handleStart = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      setTournament(createTournamentBracket('cricket', userTeam));
    } else {
      setTournament(null);
    }
    resetMatch(matchMode);
    setShellState('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    if (matchMode === 'multiplayer' && mpRoom) {
      mp.rematch();
      return;
    }
    if (matchMode === 'tournament' && tournament?.eliminated) {
      setTournament(createTournamentBracket('cricket', userTeam));
    }
    resetMatch(matchMode);
    setShellState('playing');
  };

  const handleNextLevel = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      resetMatch('tournament');
      setShellState('playing');
      return;
    }
    const nextLvl = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(nextLvl);
    levelCfgRef.current = getCricketLevelConfig(nextLvl);
    resetMatch('quick');
    setShellState('playing');
  };

  const handlePauseToggle = () => {
    setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s));
  };

  // Toss & Innings Break Interactive Actions (Both Solo & Multiplayer)
  const handleTossCall = (call: CoinSide) => {
    sound.playClick();
    if (isMpMode) {
      mp.sendAction({ type: 'cricket:toss_call', call });
    } else if (soloMatchState) {
      setSoloMatchState(resolveCricketCoinToss(soloMatchState, call));
    }
  };

  const handleTossChoice = (choice: 'bat' | 'bowl') => {
    sound.playClick();
    if (isMpMode) {
      mp.sendAction({ type: 'cricket:toss_choice', choice });
    } else if (soloMatchState) {
      const next = applyCricketTossChoice(soloMatchState, 'host', choice);
      setSoloMatchState(next);
      resetSimBall(next.battingRole !== 'host', levelCfgRef.current.speedScale);
      setLastCall(next.lastEventText);
    }
  };

  const handleNextInnings = () => {
    sound.playClick();
    if (isMpMode) {
      mp.sendAction({ type: 'cricket:next_innings' });
    } else if (soloMatchState) {
      const next = advanceFromInningsBreak(soloMatchState);
      setSoloMatchState(next);
      setRuns(0);
      setWickets(0);
      setBallsBowled(0);
      setBallLog([]);
      resetSimBall(next.battingRole !== 'host', levelCfgRef.current.speedScale);
      setLastCall(next.lastEventText);
    }
  };

  const targetDisplay = liveMatchState
    ? liveMatchState.targetRuns
    : matchMode === 'practice'
      ? null
      : levelCfg.targetRuns;
  const maxBallsDisplay = liveMatchState ? liveMatchState.totalBalls : levelCfg.totalBalls;

  const hud = (
    <div className="flex items-center gap-3 sm:gap-5 text-xs font-mono-tabular flex-wrap justify-center">
      <div>
        <span className="text-[#5F5E5B] mr-1">{battingTeamObj.shortName}</span>
        <strong className="text-[#17171A] text-sm">
          {runs}/{wickets}
        </strong>
      </div>
      {targetDisplay !== null && (
        <div>
          <span className="text-[#5F5E5B] mr-1">Target</span>
          <strong className="text-[#E54826] text-sm">{targetDisplay}</strong>
        </div>
      )}
      <div>
        <span className="text-[#5F5E5B] mr-1">Overs</span>
        <strong className="text-[#17171A]">
          {formatOversDisplay(ballsBowled)}
          {matchMode === 'practice' ? '' : ` / ${Math.round(maxBallsDisplay / 6)}.0`}
        </strong>
      </div>
      <div className="hidden lg:block text-[#5F5E5B]">
        Role:{' '}
        <strong className="text-[#17171A]">{userIsBatting ? 'Batting' : 'Bowling'}</strong>
      </div>
    </div>
  );

  const titleSetup = (
    <SportsSetupPanel
      sport="cricket"
      mode={matchMode}
      onChangeMode={setMatchMode}
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={ARCADE_MAX_LEVEL}
      accentColor={game.accentColor}
      levelSubtitle={`${levelCfg.tierName} · Chase ${levelCfg.targetRuns} in ${levelCfg.totalBalls} balls`}
      onChangeLevel={setSelectedLevel}
      teams={IPL_TEAMS}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSelectTeam}
      availablePlayers={userSquad}
      selectedPlayerId={activeBatter.id}
      onSelectPlayer={setSelectedPlayerId}
      rivalTeam={rivalTeam}
      cricketSoloOvers={soloOvers}
      onChangeCricketSoloOvers={setSoloOvers}
      cricketSoloToss={soloToss}
      onChangeCricketSoloToss={setSoloToss}
      multiplayerLobbyContent={
        <MultiplayerLobbyPanel
          sport="cricket"
          accentColor={game.accentColor}
          mp={mp}
          settings={mpSettings}
          onChangeSettings={setMpSettings}
          selectedTeamId={selectedTeamId}
          selectedPlayerId={activeBatter.id}
          selectedPlayerName={activeBatter.name}
          initialRoomCode={initialRoomCode}
        />
      }
      onOpenAuction={() => {
        sound.playClick();
        setAuctionOpen(true);
      }}
      auctionPurseCr={auctionState.pursesCr[selectedTeamId]}
      auctionSquadCount={userSquad.length}
    />
  );

  const inTossOrBreak =
    liveMatchState &&
    (liveMatchState.phase === 'toss_call' ||
      liveMatchState.phase === 'toss_choice' ||
      liveMatchState.phase === 'innings_break');

  const canActAsCaller = !isMpMode || mpRole === liveMatchState?.tossCaller;
  const canChooseBatBowl = !isMpMode || mpRole === liveMatchState?.tossWinner;

  return (
    <>
      <GameShell
        game={game}
        shellState={shellState}
        bestScore={bestScore}
        muted={muted}
        onToggleMute={onToggleMute}
        onStart={handleStart}
        onPauseToggle={handlePauseToggle}
        onRestart={handleRestart}
        onNextLevel={handleNextLevel}
        onBackToHub={onBackToHub}
        summary={summary}
        hudContent={hud}
        titleSetupContent={titleSetup}
        hideTitleStart={matchMode === 'multiplayer'}
      >
        <div className="w-full max-w-4xl flex flex-col items-center gap-3">
          {/* 3D Stadium Viewport */}
          <div className="relative w-full aspect-[16/9] min-h-[260px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-[#0F172A] shadow-sm">
            <div ref={mountRef} className="w-full h-full" />

            {/* Clean Top Broadcast Strip */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
              <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-2">
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                  style={{ backgroundColor: battingTeamObj.primaryColor, color: '#fff' }}
                >
                  {battingTeamObj.shortName} BAT
                </span>
                <span>{battingDisplayName}</span>
                <span className="text-slate-400">vs</span>
                <span
                  className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                  style={{ backgroundColor: bowlingTeamObj.primaryColor, color: '#fff' }}
                >
                  {bowlingTeamObj.shortName} BOWL
                </span>
              </div>

              <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-[#FACC15] text-[11px] font-mono-tabular font-bold">
                {mpRoom
                  ? `LIVE ${mpRoom.code} · Inn ${liveMatchState?.innings ?? 1}`
                  : liveMatchState
                    ? `Inn ${liveMatchState.innings} · ${Math.round(liveMatchState.totalBalls / 6)} Ov`
                    : matchMode === 'tournament' && tournament
                      ? `${tournament.matches[tournament.currentRound - 1]?.roundName}`
                      : matchMode === 'practice'
                        ? 'Practice Nets'
                        : `Lv ${levelCfg.level}`}
              </div>
            </div>

            {/* Interactive Coin Toss & Innings Break Overlay (Solid BG, no backdrop-blur) */}
            {inTossOrBreak && liveMatchState && (
              <div
                data-cricket-overlay={liveMatchState.phase}
                className="absolute inset-0 z-20 flex items-center justify-center bg-[#0F172A]/90 p-4"
              >
                <div className="w-full max-w-md bg-white border border-[#E4E2DC] rounded-2xl p-5 text-center shadow-lg space-y-3">
                  {liveMatchState.phase === 'toss_call' && (
                    <>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#4C1D95]">
                        Official Match Coin Toss · {Math.round(liveMatchState.totalBalls / 6)} Overs
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-[#17171A]">
                        {canActAsCaller ? 'Call Heads or Tails!' : 'Opponent Calling the Toss…'}
                      </h3>
                      <p className="text-xs text-[#5F5E5B]">
                        Winner of the toss chooses to Bat First or Bowl First.
                      </p>
                      {canActAsCaller && (
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            data-toss-call="heads"
                            onClick={() => handleTossCall('heads')}
                            className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#17171A] hover:bg-[#4C1D95] text-white font-display font-bold text-sm cursor-pointer"
                          >
                            HEADS
                          </button>
                          <button
                            type="button"
                            data-toss-call="tails"
                            onClick={() => handleTossCall('tails')}
                            className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#4C1D95] hover:opacity-90 text-white font-display font-bold text-sm cursor-pointer"
                          >
                            TAILS
                          </button>
                        </div>
                      )}
                    </>
                  )}

                  {liveMatchState.phase === 'toss_choice' && (
                    <>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                        Coin Landed {liveMatchState.tossResult?.toUpperCase()}!
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-[#17171A]">
                        {canChooseBatBowl
                          ? 'You Won the Toss!'
                          : `${liveMatchState.tossWinner === 'host' ? mpRoom?.host.name : mpRoom?.guest?.name} Won the Toss`}
                      </h3>
                      {canChooseBatBowl ? (
                        <div className="grid grid-cols-2 gap-2.5 pt-1">
                          <button
                            type="button"
                            data-toss-choice="bat"
                            onClick={() => handleTossChoice('bat')}
                            style={{ backgroundColor: game.accentColor }}
                            className="min-h-[44px] py-2.5 px-4 rounded-xl text-white font-display font-bold text-sm hover:opacity-90 cursor-pointer"
                          >
                            Elect to Bat First
                          </button>
                          <button
                            type="button"
                            data-toss-choice="bowl"
                            onClick={() => handleTossChoice('bowl')}
                            className="min-h-[44px] py-2.5 px-4 rounded-xl bg-[#17171A] hover:bg-[#4C1D95] text-white font-display font-bold text-sm cursor-pointer"
                          >
                            Elect to Bowl First
                          </button>
                        </div>
                      ) : (
                        <p className="text-xs text-[#5F5E5B]">
                          Waiting for toss winner to elect Batting or Bowling…
                        </p>
                      )}
                    </>
                  )}

                  {liveMatchState.phase === 'innings_break' && (
                    <>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                        Innings Break
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-[#17171A]">
                        Target Set: {liveMatchState.targetRuns} Runs
                      </h3>
                      <p className="text-xs text-[#5F5E5B]">
                        Innings 1 finished at {liveMatchState.innings1Runs}/{liveMatchState.innings1Wickets} in{' '}
                        {formatOversDisplay(liveMatchState.innings1Balls)} overs. Sides now swap Bat &amp; Bowl!
                      </p>
                      <button
                        type="button"
                        data-next-innings="true"
                        onClick={handleNextInnings}
                        style={{ backgroundColor: game.accentColor }}
                        className="w-full min-h-[44px] py-2.5 px-4 rounded-xl text-white font-display font-bold text-sm hover:opacity-90 cursor-pointer"
                      >
                        Start Innings 2
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Bottom-center Live Callout Pill */}
            <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
              <div className="px-3 py-1 rounded-lg bg-[#17171A]/90 text-white text-xs font-bold whitespace-nowrap">
                {lastCall}
              </div>
            </div>
          </div>

          {/* Context-Aware Controls: Batting Shots OR Bowling Deliveries */}
          {userIsBatting ? (
            <div className="w-full grid grid-cols-3 gap-2.5">
              <button
                type="button"
                data-bat-shot="pull"
                onClick={() => swingBat('pull')}
                className="min-h-[48px] py-2.5 px-3 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] active:scale-[0.98] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
              >
                Pull Shot <span className="hidden sm:inline text-[#5F5E5B]">(A)</span>
              </button>
              <button
                type="button"
                data-bat-shot="straight"
                onClick={() => swingBat('straight')}
                style={{ backgroundColor: game.accentColor }}
                className="min-h-[48px] py-2.5 px-3 rounded-xl hover:opacity-90 active:scale-[0.98] font-display font-bold text-xs sm:text-sm text-white cursor-pointer touch-manipulation"
              >
                Lofted Drive <span className="hidden sm:inline opacity-80">(S / Space)</span>
              </button>
              <button
                type="button"
                data-bat-shot="drive"
                onClick={() => swingBat('drive')}
                className="min-h-[48px] py-2.5 px-3 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] active:scale-[0.98] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
              >
                Cover Drive <span className="hidden sm:inline text-[#5F5E5B]">(D)</span>
              </button>
            </div>
          ) : (
            <div className="w-full grid grid-cols-3 gap-2.5">
              <button
                type="button"
                data-bowl-delivery="yorker"
                onClick={() => triggerBowlDelivery('yorker')}
                className="min-h-[48px] py-2.5 px-3 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] active:scale-[0.98] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
              >
                Bowl Yorker <span className="hidden sm:inline text-[#5F5E5B]">(A)</span>
              </button>
              <button
                type="button"
                data-bowl-delivery="swing"
                onClick={() => triggerBowlDelivery('swing')}
                className="min-h-[48px] py-2.5 px-3 rounded-xl bg-[#4C1D95] text-white hover:opacity-90 active:scale-[0.98] font-display font-bold text-xs sm:text-sm cursor-pointer touch-manipulation"
              >
                Bowl Outswinger <span className="hidden sm:inline opacity-80">(S / Space)</span>
              </button>
              <button
                type="button"
                data-bowl-delivery="bouncer"
                onClick={() => triggerBowlDelivery('bouncer')}
                className="min-h-[48px] py-2.5 px-3 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] active:scale-[0.98] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
              >
                Bowl Bouncer <span className="hidden sm:inline text-[#5F5E5B]">(D)</span>
              </button>
            </div>
          )}

          {/* Over / Ball Log Strip */}
          {ballLog.length > 0 && (
            <div className="w-full flex items-center justify-center gap-1.5 flex-wrap">
              {ballLog.map((b, i) => (
                <span
                  key={i}
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center text-xs font-mono-tabular font-bold border ${
                    b === 'W'
                      ? 'bg-[#DC2626] text-white border-[#DC2626]'
                      : b === '6' || b === '4'
                        ? 'bg-[#15803D] text-white border-[#15803D]'
                        : 'bg-white text-[#17171A] border-[#E4E2DC]'
                  }`}
                >
                  {b}
                </span>
              ))}
            </div>
          )}
        </div>
      </GameShell>

      {auctionOpen && (
        <CricketAuction3DModal
          auction={auctionState}
          onUpdateAuction={handleUpdateAuction}
          onClose={() => setAuctionOpen(false)}
        />
      )}
    </>
  );
};
