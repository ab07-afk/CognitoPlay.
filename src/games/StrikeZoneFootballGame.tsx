import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Award,
  Coins,
  Film,
  Gavel,
  Shield,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { getGameById } from '../data/gameCatalog';
import {
  FOOTBALL_TEAMS,
  getDefaultOpponentTeam,
  getTeamById,
} from '../data/sportsTeams';
import { advanceTournamentBracket, createTournamentBracket } from '../logic/auctionLogic';
import {
  applyFootballMatchRewards,
  BALL_RADIUS,
  computeFootballPlayerRating,
  computeSquadOverall,
  createInitialFootballAuction,
  findBestPassTargetIndex,
  findFootballPlayerById,
  GOAL_DEPTH,
  GOAL_HALF_WIDTH,
  GOAL_HEIGHT,
  PITCH_HALF_LENGTH,
  PITCH_HALF_WIDTH,
  stepFootballBall,
  type FootballAuctionState,
  type FootballBallState,
  type FootballCareerSave,
  type FootballMode,
  type FootballStadium,
  type FootballWeather,
} from '../logic/footballLogic';
import { ARCADE_MAX_LEVEL, getFootballLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import { DEFAULT_MULTIPLAYER_SETTINGS } from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { loadFootballCareer, saveFootballCareer } from '../logic/storage';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  FootballAuction3DModal,
  type FootballHubTab,
} from '../three/FootballAuction3DModal';
import {
  createContactShadowTexture,
  createDrawLoop,
  createFootballPitchTexture,
  createStudioContext,
} from '../three/threeUtils';
import type {
  GameShellState,
  MultiplayerSettings,
  PlayerProfile,
  RunSummary,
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

interface PitchUnit {
  x: number;
  z: number;
  vx: number;
  vz: number;
  homeX: number;
  homeZ: number;
  facing: number;
  isGk: boolean;
  side: 'home' | 'away';
  rating: number;
  kickAnim: number;
  tackleCooldown: number;
  diveOffset: number;
  player: PlayerProfile;
}

interface ReplayFrame {
  bx: number;
  by: number;
  bz: number;
  units: Array<{ x: number; z: number; facing: number; diveOffset: number }>;
}

const HOME_FORMATION: Array<{ x: number; z: number; isGk: boolean }> = [
  { x: -PITCH_HALF_LENGTH + 1.4, z: 0, isGk: true },
  { x: -13.5, z: -5.2, isGk: false },
  { x: -12.0, z: 5.2, isGk: false },
  { x: -5.5, z: -2.6, isGk: false },
  { x: -2.8, z: 2.2, isGk: false },
];

const AWAY_FORMATION: Array<{ x: number; z: number; isGk: boolean }> = [
  { x: PITCH_HALF_LENGTH - 1.4, z: 0, isGk: true },
  { x: 13.5, z: 5.2, isGk: false },
  { x: 12.0, z: -5.2, isGk: false },
  { x: 5.5, z: 2.6, isGk: false },
  { x: 2.8, z: -2.2, isGk: false },
];

export const StrikeZoneFootballGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('football');

  const [career, setCareer] = useState<FootballCareerSave>(() => loadFootballCareer());
  const updateCareer = useCallback((next: FootballCareerSave) => {
    setCareer(next);
    saveFootballCareer(next);
  }, []);

  const [mode, setMode] = useState<FootballMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [weather, setWeather] = useState<FootballWeather>('night');
  const [stadium, setStadium] = useState<FootballStadium>('ama_arena');
  const [selectedTeamId, setSelectedTeamId] = useState(() => career.clubId);
  const [selectedPlayerId, setSelectedPlayerId] = useState(() => {
    const club = getTeamById('football', career.clubId);
    return club.captainId;
  });

  const [auctionState, setAuctionState] = useState<FootballAuctionState>(() =>
    createInitialFootballAuction(career.clubId)
  );
  const [clubHubOpen, setClubHubOpen] = useState(false);
  const [clubHubTab, setClubHubTab] = useState<FootballHubTab>('auction');
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  const mpRoom = mode === 'multiplayer' && mp.room?.sport === 'football' ? mp.room : null;
  const mpRole = mp.role;
  const isMpMode = mpRoom !== null;

  const userTeam = getTeamById('football', selectedTeamId);
  const rivalTeam = mpRoom
    ? getTeamById(
        'football',
        mpRole === 'host'
          ? mpRoom.guest?.teamId ?? FOOTBALL_TEAMS[1].id
          : mpRoom.host.teamId
      )
    : mode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('football', selectedTeamId, selectedLevel)
      : mode === 'career'
        ? getDefaultOpponentTeam('football', selectedTeamId, career.matchday)
        : getDefaultOpponentTeam('football', selectedTeamId, selectedLevel);

  const activeStar =
    userTeam.players.find((p) => p.id === selectedPlayerId) ?? userTeam.players[0];

  const baseLevelCfg = getFootballLevelConfig(
    mode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 45
        : tournament.currentRound === 2
          ? 110
          : 175
      : mode === 'career'
        ? Math.min(200, career.matchday * 10)
        : mode === 'training'
          ? 15
          : selectedLevel
  );

  const activeWeather: FootballWeather = mpRoom
    ? mpRoom.settings.footballWeather
    : weather;

  const matchDurationSec = mpRoom
    ? mpRoom.settings.footballSeconds
    : mode === 'training'
      ? 60
      : baseLevelCfg.matchSeconds;

  const aiScale = mpRoom
    ? mpRoom.settings.footballAiLevel === 'pro'
      ? 1.15
      : 0.92
    : baseLevelCfg.aiSpeedScale;

  const keeperScale = mpRoom
    ? mpRoom.settings.footballAiLevel === 'pro'
      ? 1.15
      : 0.92
    : baseLevelCfg.keeperReflex;

  // Build starting 5 squads
  const buildUserFive = useCallback((): PlayerProfile[] => {
    if (mode === 'ultimate') {
      const resolved = career.lineupPlayerIds
        .map((id) => findFootballPlayerById(id))
        .filter((p): p is PlayerProfile => Boolean(p));
      if (resolved.length >= 5) {
        // Put goalkeeper first if present
        const gkIdx = resolved.findIndex((p) => p.role === 'Goalkeeper');
        if (gkIdx > 0) {
          const copy = [...resolved];
          const [gk] = copy.splice(gkIdx, 1);
          copy.unshift(gk);
          return copy.slice(0, 5);
        }
        return resolved.slice(0, 5);
      }
    }
    const gk =
      userTeam.players.find((p) => p.role === 'Goalkeeper') ?? userTeam.players[4];
    const outfield = userTeam.players.filter((p) => p.id !== gk.id);
    // Ensure selected star is last (primary striker slot #4)
    const sorted = [...outfield].sort((a, b) =>
      a.id === selectedPlayerId ? 1 : b.id === selectedPlayerId ? -1 : 0
    );
    return [gk, ...sorted.slice(0, 4)];
  }, [career.lineupPlayerIds, mode, selectedPlayerId, userTeam.players]);

  const buildRivalFive = useCallback((): PlayerProfile[] => {
    const gk =
      rivalTeam.players.find((p) => p.role === 'Goalkeeper') ?? rivalTeam.players[4];
    const outfield = rivalTeam.players.filter((p) => p.id !== gk.id);
    return [gk, ...outfield.slice(0, 4)];
  }, [rivalTeam.players]);

  const handleSelectClub = (clubId: string) => {
    setSelectedTeamId(clubId);
    const club = getTeamById('football', clubId);
    setSelectedPlayerId(club.captainId);
    setAuctionState(createInitialFootballAuction(clubId));
    updateCareer({
      ...career,
      clubId,
      ownedPlayerIds: Array.from(
        new Set([...career.ownedPlayerIds, ...club.players.map((p) => p.id)])
      ),
    });
  };

  // Match Runtime State
  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [timeLeft, setTimeLeft] = useState(matchDurationSec);
  const [shotCharge, setShotCharge] = useState(0);
  const [stamina, setStamina] = useState(100);
  const [controlledName, setControlledName] = useState(activeStar.name);
  const [bannerText, setBannerText] = useState('Kickoff Ready');
  const [isReplaying, setIsReplaying] = useState(false);
  const [trainingPts, setTrainingPts] = useState(0);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const shellStateRef = useRef(shellState);
  shellStateRef.current = shellState;
  const modeRef = useRef(mode);
  modeRef.current = mode;
  const weatherRef = useRef(activeWeather);
  weatherRef.current = activeWeather;
  const stadiumRef = useRef(stadium);
  stadiumRef.current = stadium;
  const careerRef = useRef(career);
  careerRef.current = career;
  const tournamentRef = useRef(tournament);
  tournamentRef.current = tournament;
  const mpRef = useRef(mp);
  mpRef.current = mp;
  const mpRoomRef = useRef(mpRoom);
  mpRoomRef.current = mpRoom;
  const mpRoleRef = useRef(mpRole);
  mpRoleRef.current = mpRole;
  const aiScaleRef = useRef(aiScale);
  aiScaleRef.current = aiScale;
  const keeperScaleRef = useRef(keeperScale);
  keeperScaleRef.current = keeperScale;

  // Input refs (Keyboard + Virtual Joystick + Action buttons)
  const keysRef = useRef<Set<string>>(new Set());
  const joyVecRef = useRef({ x: 0, z: 0 });
  const touchSprintRef = useRef(false);
  const chargingShotRef = useRef(false);
  const chargeValRef = useRef(0);
  const pendingActionRef = useRef<'pass' | 'tackle' | 'shoot' | null>(null);

  const hostIsLocal = !isMpMode || mpRole === 'host';
  const leftClub = hostIsLocal ? userTeam : rivalTeam;
  const rightClub = hostIsLocal ? rivalTeam : userTeam;

  const simRef = useRef<{
    ball: FootballBallState;
    units: PitchUnit[];
    controlledIdx: number;
    homeGoals: number;
    awayGoals: number;
    trainingPts: number;
    passesCompleted: number;
    tacklesWon: number;
    timeLeft: number;
    stamina: number;
    resetPause: number;
    goalCelebration: number;
    ended: boolean;
    hudAccum: number;
    syncAccum: number;
    replayBuffer: ReplayFrame[];
    replayPlaying: boolean;
    replayFrames: ReplayFrame[];
    replayCursor: number;
    remoteTargetX: number;
    remoteTargetZ: number;
    remoteFacing: number;
    targetRingZ: number;
  }>({
    ball: { x: 0, y: BALL_RADIUS, z: 0, vx: 0, vy: 0, vz: 0, spinY: 0 },
    units: [],
    controlledIdx: 4,
    homeGoals: 0,
    awayGoals: 0,
    trainingPts: 0,
    passesCompleted: 0,
    tacklesWon: 0,
    timeLeft: matchDurationSec,
    stamina: 100,
    resetPause: 0,
    goalCelebration: 0,
    ended: false,
    hudAccum: 0,
    syncAccum: 0,
    replayBuffer: [],
    replayPlaying: false,
    replayFrames: [],
    replayCursor: 0,
    remoteTargetX: 2.8,
    remoteTargetZ: -2.2,
    remoteFacing: -Math.PI / 2,
    targetRingZ: 0,
  });

  const buildUnits = useCallback((): PitchUnit[] => {
    const homeFive = hostIsLocal ? buildUserFive() : buildRivalFive();
    const awayFive = hostIsLocal ? buildRivalFive() : buildUserFive();
    const c = careerRef.current;

    const units: PitchUnit[] = [];
    for (let i = 0; i < 5; i++) {
      const f = HOME_FORMATION[i];
      const pl = homeFive[i] ?? userTeam.players[i % userTeam.players.length];
      units.push({
        x: f.x,
        z: f.z,
        vx: 0,
        vz: 0,
        homeX: f.x,
        homeZ: f.z,
        facing: Math.PI / 2,
        isGk: f.isGk,
        side: 'home',
        rating: computeFootballPlayerRating(pl, c),
        kickAnim: 0,
        tackleCooldown: 0,
        diveOffset: 0,
        player: pl,
      });
    }
    for (let i = 0; i < 5; i++) {
      const f = AWAY_FORMATION[i];
      const pl = awayFive[i] ?? rivalTeam.players[i % rivalTeam.players.length];
      units.push({
        x: f.x,
        z: f.z,
        vx: 0,
        vz: 0,
        homeX: f.x,
        homeZ: f.z,
        facing: -Math.PI / 2,
        isGk: f.isGk,
        side: 'away',
        rating: pl.rating,
        kickAnim: 0,
        tackleCooldown: 0,
        diveOffset: 0,
        player: pl,
      });
    }
    return units;
  }, [buildRivalFive, buildUserFive, hostIsLocal, rivalTeam.players, userTeam.players]);

  const resetPositionsForKickoff = useCallback((units: PitchUnit[], ball: FootballBallState) => {
    ball.x = 0;
    ball.y = BALL_RADIUS;
    ball.z = 0;
    ball.vx = 0;
    ball.vy = 0;
    ball.vz = 0;
    ball.spinY = 0;
    for (let i = 0; i < units.length; i++) {
      units[i].x = units[i].homeX;
      units[i].z = units[i].homeZ;
      units[i].vx = 0;
      units[i].vz = 0;
      units[i].facing = units[i].side === 'home' ? Math.PI / 2 : -Math.PI / 2;
      units[i].diveOffset = 0;
    }
  }, []);

  const resetFullMatch = useCallback(() => {
    const units = buildUnits();
    const s = simRef.current;
    s.units = units;
    resetPositionsForKickoff(units, s.ball);
    s.controlledIdx = hostIsLocal ? 4 : 9;
    s.homeGoals = 0;
    s.awayGoals = 0;
    s.trainingPts = 0;
    s.passesCompleted = 0;
    s.tacklesWon = 0;
    s.timeLeft = matchDurationSec;
    s.stamina = 100;
    s.resetPause = 0.5;
    s.goalCelebration = 0;
    s.ended = false;
    s.replayBuffer = [];
    s.replayPlaying = false;
    s.replayFrames = [];
    s.replayCursor = 0;
    chargingShotRef.current = false;
    chargeValRef.current = 0;

    setHomeGoals(0);
    setAwayGoals(0);
    setTimeLeft(matchDurationSec);
    setShotCharge(0);
    setStamina(100);
    setTrainingPts(0);
    setIsReplaying(false);
    setControlledName(units[s.controlledIdx]?.player.name ?? activeStar.name);
    setBannerText(mode === 'training' ? 'Training Drill: Hit Goal Targets!' : 'Kickoff!');
    setSummary(null);
  }, [activeStar.name, buildUnits, hostIsLocal, matchDurationSec, mode, resetPositionsForKickoff]);

  const triggerInstantReplay = useCallback(() => {
    const s = simRef.current;
    if (s.replayBuffer.length < 15 || s.replayPlaying) return;
    s.replayFrames = s.replayBuffer.slice(-140);
    s.replayCursor = 0;
    s.replayPlaying = true;
    setIsReplaying(true);
    setBannerText('INSTANT 3D REPLAY');
  }, []);

  const skipReplay = useCallback(() => {
    const s = simRef.current;
    s.replayPlaying = false;
    setIsReplaying(false);
    if (!s.ended) {
      setBannerText('Play Live');
    }
  }, []);

  const finishMatch = useCallback(
    (hGoals: number, aGoals: number) => {
      const s = simRef.current;
      if (s.ended) return;
      s.ended = true;
      s.replayPlaying = false;
      setIsReplaying(false);

      const m = modeRef.current;
      const myGoals = hostIsLocal ? hGoals : aGoals;
      const oppGoals = hostIsLocal ? aGoals : hGoals;
      const won = m === 'training' ? s.trainingPts >= 300 || myGoals >= 2 : myGoals > oppGoals;
      const draw = myGoals === oppGoals && m !== 'training';

      if (won) sound.playWin();
      else if (!draw) sound.playLose();
      else sound.playClick();

      const rewardRes = applyFootballMatchRewards(careerRef.current, {
        mode: m,
        goalsFor: myGoals,
        goalsAgainst: oppGoals,
        passesCompleted: s.passesCompleted,
        tacklesWon: s.tacklesWon,
      });

      let nextCareer = rewardRes.save;
      let trophyMsg = '';

      if (m === 'tournament' && tournamentRef.current) {
        const updatedBracket = advanceTournamentBracket(
          tournamentRef.current,
          won,
          myGoals,
          oppGoals
        );
        setTournament(updatedBracket);
        if (updatedBracket.champion) {
          nextCareer = { ...nextCareer, trophies: nextCareer.trophies + 1 };
          trophyMsg = ' · Cup Champions (+1 Trophy)!';
        }
      }

      updateCareer(nextCareer);

      const totalScore =
        m === 'training'
          ? s.trainingPts + myGoals * 120
          : myGoals * 160 + s.passesCompleted * 15 + s.tacklesWon * 25 + (won ? 240 : draw ? 90 : 30);

      onFinishRun(totalScore, won, baseLevelCfg.level);

      if (mpRoomRef.current) {
        mpRef.current.sendAction({
          type: 'player:progress',
          score: myGoals,
          secondaryStat: `${myGoals}-${oppGoals}`,
          finished: true,
        });
      }

      const headline =
        m === 'training'
          ? 'Training Session Complete'
          : won
            ? 'Full-Time Victory!'
            : draw
              ? 'Full-Time Draw'
              : 'Full-Time Defeat';

      setSummary({
        won,
        headline,
        subline: `${leftClub.shortName} ${hGoals} – ${aGoals} ${rightClub.shortName} · +${rewardRes.earnedCoins} Coins · +${rewardRes.earnedXp} XP${trophyMsg}`,
        score: totalScore,
        stats: [
          { label: 'Final Score', value: `${hGoals} - ${aGoals}` },
          { label: 'Coins Earned', value: `+${rewardRes.earnedCoins}` },
          { label: 'XP Gained', value: `+${rewardRes.earnedXp}` },
        ],
        canAdvanceLevel: won && m === 'quick' && selectedLevel < ARCADE_MAX_LEVEL,
        nextLevelLabel: `Play Level ${selectedLevel + 1}`,
      });
      setShellState('gameover');
    },
    [
      baseLevelCfg.level,
      hostIsLocal,
      leftClub.shortName,
      onFinishRun,
      rightClub.shortName,
      selectedLevel,
      updateCareer,
    ]
  );

  // Sync MP room start & football events
  useEffect(() => {
    if (mpRoom?.status === 'playing' && shellState === 'title') {
      resetFullMatch();
      setShellState('playing');
    }
  }, [mpRoom?.status, resetFullMatch, shellState]);

  useEffect(() => {
    return mp.subscribeEvents((ev) => {
      const s = simRef.current;
      if (ev.type === 'football:sync') {
        s.remoteTargetX = ev.px;
        s.remoteTargetZ = ev.pz;
        s.remoteFacing = ev.facing;
        if (
          typeof ev.bx === 'number' &&
          typeof ev.bz === 'number' &&
          typeof ev.by === 'number' &&
          typeof ev.bvx === 'number' &&
          typeof ev.bvz === 'number' &&
          typeof ev.bvy === 'number'
        ) {
          // Accept ball snapshot if guest sent a kick/tackle OR if we are guest receiving host's authoritative physics
          if (mpRoleRef.current === 'guest' || ev.action === 'kick' || ev.action === 'tackle') {
            s.ball.x = ev.bx;
            s.ball.y = ev.by;
            s.ball.z = ev.bz;
            s.ball.vx = ev.bvx;
            s.ball.vy = ev.bvy;
            s.ball.vz = ev.bvz;
          }
        }
      } else if (ev.type === 'football:goal_event') {
        s.homeGoals = ev.hostScore;
        s.awayGoals = ev.guestScore;
        setHomeGoals(ev.hostScore);
        setAwayGoals(ev.guestScore);
        sound.playWin();
        setBannerText(
          `GOAL! ${ev.scorerRole === 'host' ? leftClub.shortName : rightClub.shortName} scores!`
        );
        triggerInstantReplay();
        resetPositionsForKickoff(s.units, s.ball);
        s.resetPause = 1.4;
      }
    });
  }, [leftClub.shortName, mp, resetPositionsForKickoff, rightClub.shortName, triggerInstantReplay]);

  // Action triggers usable by both Keyboard and Mobile Touch Buttons
  const performPass = useCallback(() => {
    if (shellStateRef.current !== 'playing') return;
    pendingActionRef.current = 'pass';
  }, []);

  const performTackle = useCallback(() => {
    if (shellStateRef.current !== 'playing') return;
    pendingActionRef.current = 'tackle';
  }, []);

  const beginShotCharge = useCallback(() => {
    if (shellStateRef.current !== 'playing') return;
    chargingShotRef.current = true;
  }, []);

  const releaseShotCharge = useCallback(() => {
    if (!chargingShotRef.current) return;
    chargingShotRef.current = false;
    pendingActionRef.current = 'shoot';
  }, []);

  // Keyboard Listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellStateRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      if (
        ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'w', 'a', 's', 'd'].includes(k)
      ) {
        e.preventDefault();
      }
      keysRef.current.add(k);

      if (k === 'k' && !e.repeat) performPass();
      if (k === 'l' && !e.repeat) performTackle();
      if ((k === ' ' || k === 'j') && !e.repeat) beginShotCharge();
      if (k === 'r' && !e.repeat) {
        if (simRef.current.replayPlaying) skipReplay();
        else triggerInstantReplay();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      keysRef.current.delete(k);
      if (k === ' ' || k === 'j') releaseShotCharge();
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [beginShotCharge, performPass, performTackle, releaseShotCharge, skipReplay, triggerInstantReplay]);

  // Pre-seed units on mount
  useEffect(() => {
    if (simRef.current.units.length === 0) {
      resetFullMatch();
    }
  }, [resetFullMatch]);

  // ---------------------------------------------------------------------------
  // Three.js 3D Football Stadium, Players, Weather, Physics & Replay Loop
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x0f172a,
      fogNear: 40,
      fogFar: 120,
      fov: 46,
      testId: 'football-3d-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;

    // Lights stored for dynamic weather updates
    const sunLight = new THREE.DirectionalLight(0xfff5e4, 2.3);
    sunLight.position.set(16, 26, 18);
    sunLight.castShadow = !isSoftwareGl;
    if (!isSoftwareGl) {
      sunLight.shadow.mapSize.set(1024, 1024);
      sunLight.shadow.camera.left = -28;
      sunLight.shadow.camera.right = 28;
      sunLight.shadow.camera.top = 22;
      sunLight.shadow.camera.bottom = -22;
      sunLight.shadow.camera.near = 2;
      sunLight.shadow.camera.far = 70;
    }
    const hemiLight = new THREE.HemisphereLight(0xc7e0ff, 0x1b4d2e, 1.05);
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.85);
    rimLight.position.set(-16, 12, -18);
    scene.add(sunLight, hemiLight, rimLight);

    // Outer stadium floor & turf pitch
    const apron = new THREE.Mesh(
      new THREE.PlaneGeometry(82, 58),
      new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.92 })
    );
    apron.rotation.x = -Math.PI / 2;
    apron.position.y = -0.02;
    apron.receiveShadow = true;
    scene.add(apron);

    const pitchTex = createFootballPitchTexture(maxAnisotropy);
    const pitchMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(PITCH_HALF_LENGTH * 2 + 4.4, PITCH_HALF_WIDTH * 2 + 3.4),
      new THREE.MeshStandardMaterial({ map: pitchTex, roughness: 0.86, metalness: 0.02 })
    );
    pitchMesh.rotation.x = -Math.PI / 2;
    pitchMesh.receiveShadow = true;
    scene.add(pitchMesh);

    // Perimeter LED Advertising Boards
    const adBoardMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      emissive: 0x1e293b,
      roughness: 0.4,
    });
    const northBoard = new THREE.Mesh(
      new THREE.BoxGeometry(PITCH_HALF_LENGTH * 2 + 6, 0.9, 0.35),
      adBoardMat
    );
    northBoard.position.set(0, 0.45, -PITCH_HALF_WIDTH - 2.2);
    const southBoard = northBoard.clone();
    southBoard.position.z = PITCH_HALF_WIDTH + 2.2;
    scene.add(northBoard, southBoard);

    // 3D Goals at Left (-PITCH_HALF_LENGTH) and Right (+PITCH_HALF_LENGTH)
    const buildGoal = (sideSign: -1 | 1) => {
      const g = new THREE.Group();
      const postMat = new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        roughness: 0.25,
        metalness: 0.35,
      });
      const netMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        wireframe: true,
        transparent: true,
        opacity: 0.42,
      });
      const gx = sideSign * PITCH_HALF_LENGTH;
      const postGeo = new THREE.CylinderGeometry(0.085, 0.085, GOAL_HEIGHT, 12);
      const p1 = new THREE.Mesh(postGeo, postMat);
      p1.position.set(gx, GOAL_HEIGHT / 2, -GOAL_HALF_WIDTH);
      const p2 = new THREE.Mesh(postGeo, postMat);
      p2.position.set(gx, GOAL_HEIGHT / 2, GOAL_HALF_WIDTH);
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.085, 0.085, GOAL_HALF_WIDTH * 2 + 0.16, 12),
        postMat
      );
      bar.rotation.x = Math.PI / 2;
      bar.position.set(gx, GOAL_HEIGHT, 0);

      // Back net frame
      const netBox = new THREE.Mesh(
        new THREE.BoxGeometry(GOAL_DEPTH, GOAL_HEIGHT, GOAL_HALF_WIDTH * 2),
        netMat
      );
      netBox.position.set(gx + sideSign * (GOAL_DEPTH / 2), GOAL_HEIGHT / 2, 0);
      g.add(p1, p2, bar, netBox);
      return g;
    };
    scene.add(buildGoal(-1), buildGoal(1));

    // Tiered Stadium Grandstands + 4 Floodlight Towers
    const standMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const northStand = new THREE.Mesh(new THREE.BoxGeometry(58, 5.2, 6.5), standMat);
    northStand.position.set(0, 2.6, -PITCH_HALF_WIDTH - 6.6);
    const southStand = northStand.clone();
    southStand.position.z = PITCH_HALF_WIDTH + 6.6;
    const westStand = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 34), standMat);
    westStand.position.set(-PITCH_HALF_LENGTH - 6.8, 2.2, 0);
    const eastStand = westStand.clone();
    eastStand.position.x = PITCH_HALF_LENGTH + 6.8;
    scene.add(northStand, southStand, westStand, eastStand);

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.65, roughness: 0.35 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 1.0,
    });
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 15, 10), poleMat);
        pole.position.set(sx * 29, 7.5, sz * 20);
        const head = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.7), lampMat);
        head.position.set(sx * 28.5, 15, sz * 19.5);
        head.lookAt(0, 0, 0);
        scene.add(pole, head);
      }
    }

    // InstancedMesh Animated Stadium Crowd (260 spectators)
    const CROWD_COUNT = 260;
    const crowdGeo = new THREE.CapsuleGeometry(0.22, 0.38, 4, 8);
    const crowdMat = new THREE.MeshStandardMaterial({ roughness: 0.85 });
    const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowdMat, CROWD_COUNT);
    crowdMesh.frustumCulled = false;
    const crowdBasePos: Array<{ x: number; y: number; z: number; phase: number }> = [];
    const dummy = new THREE.Object3D();
    const cColor = new THREE.Color();
    const palette = [0xef4444, 0x3b82f6, 0xfacc15, 0xf8fafc, 0x22c55e, 0xa855f7];

    for (let i = 0; i < CROWD_COUNT; i++) {
      let x = 0;
      let y = 5.4;
      let z = -PITCH_HALF_WIDTH - 5.0;
      if (i < 100) {
        // North stand
        const row = Math.floor(i / 50);
        x = -25 + (i % 50) * 1.02;
        y = 5.5 + row * 0.4;
        z = -PITCH_HALF_WIDTH - 4.4 - row * 1.8;
      } else if (i < 190) {
        const j = i - 100;
        const row = Math.floor(j / 45);
        x = -23 + (j % 45) * 1.04;
        y = 5.5 + row * 0.4;
        z = PITCH_HALF_WIDTH + 4.4 + row * 1.8;
      } else if (i < 225) {
        const j = i - 190;
        x = -PITCH_HALF_LENGTH - 5.2;
        y = 4.8;
        z = -15 + j * 0.88;
      } else {
        const j = i - 225;
        x = PITCH_HALF_LENGTH + 5.2;
        y = 4.8;
        z = -15 + j * 0.88;
      }
      crowdBasePos.push({ x, y, z, phase: i * 0.41 });
      cColor.setHex(palette[i % palette.length]);
      crowdMesh.setColorAt(i, cColor);
      dummy.position.set(x, y, z);
      dummy.updateMatrix();
      crowdMesh.setMatrixAt(i, dummy.matrix);
    }
    if (crowdMesh.instanceColor) crowdMesh.instanceColor.needsUpdate = true;
    crowdMesh.instanceMatrix.needsUpdate = true;
    scene.add(crowdMesh);

    // InstancedMesh Weather Particles (Rain / Snow)
    const WEATHER_COUNT = 240;
    const weatherMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.05, 0.36, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.65 }),
      WEATHER_COUNT
    );
    weatherMesh.frustumCulled = false;
    weatherMesh.visible = false;
    const weatherPts = Array.from({ length: WEATHER_COUNT }, (_, idx) => ({
      x: ((idx * 37) % 60) - 30,
      y: ((idx * 19) % 18) + 1,
      z: ((idx * 53) % 40) - 20,
      speed: 8 + (idx % 5) * 2.2,
    }));
    scene.add(weatherMesh);

    // Training Mode Target Ring inside right goal
    const trainingTargetGroup = new THREE.Group();
    const targetRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.85, 0.09, 10, 28),
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xeab308,
        emissiveIntensity: 0.7,
      })
    );
    targetRingMesh.rotation.y = Math.PI / 2;
    trainingTargetGroup.add(targetRingMesh);
    trainingTargetGroup.position.set(PITCH_HALF_LENGTH - 0.1, 1.35, 0);
    trainingTargetGroup.visible = false;
    scene.add(trainingTargetGroup);

    // 3D Soccer Ball + Ground Shadow
    const ballGroup = new THREE.Group();
    const ballSphere = new THREE.Mesh(
      new THREE.SphereGeometry(BALL_RADIUS, 20, 20),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.05 })
    );
    ballSphere.castShadow = true;
    const ballSeams = new THREE.Mesh(
      new THREE.IcosahedronGeometry(BALL_RADIUS + 0.004, 0),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, wireframe: true })
    );
    ballGroup.add(ballSphere, ballSeams);
    scene.add(ballGroup);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 18),
      new THREE.MeshBasicMaterial({
        map: createContactShadowTexture(),
        transparent: true,
        depthWrite: false,
        opacity: 0.65,
      })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.02;
    scene.add(ballShadow);

    // Active Controlled Player Ring & Pass Target Ring
    const activeRing = new THREE.Mesh(
      new THREE.RingGeometry(0.48, 0.64, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    activeRing.rotation.x = -Math.PI / 2;
    activeRing.position.y = 0.03;
    scene.add(activeRing);

    const passRing = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.78,
      })
    );
    passRing.rotation.x = -Math.PI / 2;
    passRing.position.y = 0.03;
    scene.add(passRing);

    // 10 Articulated 3D Footballer Rigs (5 Home + 5 Away)
    const playerRigs: AthleteRig[] = [];
    for (let i = 0; i < 10; i++) {
      const isHome = i < 5;
      const isGk = i === 0 || i === 5;
      const club = isHome ? leftClub : rightClub;
      const rig = createAthleteCharacter({
        primaryColor: isGk ? (isHome ? '#f59e0b' : '#22c55e') : club.primaryColor,
        secondaryColor: club.secondaryColor,
        gear: isGk ? 'gk_gloves' : 'none',
        headwear: 'hair',
        footballKit: true,
        scale: 0.94,
      });
      playerRigs.push(rig);
      scene.add(rig.group);
    }

    // Apply initial kit/skin colors helper
    let appliedColorsKey = '';
    let appliedEnvKey = '';

    const applyEnvironmentVisuals = (w: FootballWeather, st: FootballStadium) => {
      const key = `${w}|${st}`;
      if (key === appliedEnvKey) return;
      appliedEnvKey = key;

      if (w === 'clear') {
        scene.background = new THREE.Color(st === 'alpine_park' ? 0xbfe3ff : 0x93c5fd);
        scene.fog = new THREE.Fog(0xbfdbfe, 46, 130);
        sunLight.intensity = 2.6;
        sunLight.color.setHex(0xfff7e6);
        hemiLight.intensity = 1.2;
        lampMat.emissiveIntensity = 0.15;
        weatherMesh.visible = false;
      } else if (w === 'night') {
        scene.background = new THREE.Color(0x090f24);
        scene.fog = new THREE.Fog(0x090f24, 42, 125);
        sunLight.intensity = 2.15;
        sunLight.color.setHex(0xe0f2fe);
        hemiLight.intensity = 0.95;
        lampMat.emissiveIntensity = 1.4;
        weatherMesh.visible = false;
      } else if (w === 'rain') {
        scene.background = new THREE.Color(0x1e293b);
        scene.fog = new THREE.Fog(0x1e293b, 30, 95);
        sunLight.intensity = 1.55;
        sunLight.color.setHex(0x94a3b8);
        hemiLight.intensity = 0.88;
        lampMat.emissiveIntensity = 1.2;
        weatherMesh.visible = true;
        weatherMesh.scale.set(1, 1.4, 1);
      } else {
        // snow
        scene.background = new THREE.Color(0xcbd5e1);
        scene.fog = new THREE.Fog(0xcbd5e1, 28, 92);
        sunLight.intensity = 1.9;
        sunLight.color.setHex(0xf8fafc);
        hemiLight.intensity = 1.25;
        lampMat.emissiveIntensity = 0.65;
        weatherMesh.visible = true;
        weatherMesh.scale.set(1.8, 0.35, 1.8);
      }

      const standHex =
        st === 'continental_bowl' ? 0x450a0a : st === 'alpine_park' ? 0x3f2e21 : 0x1e293b;
      standMat.color.setHex(standHex);
    };

    const camTarget = new THREE.Vector3(0, 1.2, 0);
    const camGoalPos = new THREE.Vector3(0, 18.5, 25);
    camera.position.copy(camGoalPos);
    camera.lookAt(camTarget);

    const onResize = () => studio.resize();
    window.addEventListener('resize', onResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const s = simRef.current;
      const units = s.units;
      const curWeather = weatherRef.current;
      const curStadium = stadiumRef.current;
      applyEnvironmentVisuals(curWeather, curStadium);

      // Update player kit/skin visuals when teams change
      const colorKey = `${leftClub.id}|${rightClub.id}|${units.map((u) => u.player.id).join(',')}`;
      if (colorKey !== appliedColorsKey && units.length === 10) {
        appliedColorsKey = colorKey;
        for (let i = 0; i < 10; i++) {
          const u = units[i];
          const club = u.side === 'home' ? leftClub : rightClub;
          const primary = u.isGk ? (u.side === 'home' ? '#f59e0b' : '#10b981') : club.primaryColor;
          playerRigs[i].setColors(
            primary,
            club.secondaryColor,
            u.player.skinTone,
            u.player.hairColor
          );
        }
      }

      // Training target visibility
      trainingTargetGroup.visible = modeRef.current === 'training';
      if (trainingTargetGroup.visible) {
        s.targetRingZ = Math.sin(elapsed * 1.45) * 2.1;
        trainingTargetGroup.position.z = s.targetRingZ;
      }

      // Animate crowd excitement
      const cheerSpeed = s.goalCelebration > 0 ? 10 : 2.6;
      const cheerAmp = s.goalCelebration > 0 ? 0.32 : 0.06;
      for (let i = 0; i < CROWD_COUNT; i++) {
        const cp = crowdBasePos[i];
        dummy.position.set(
          cp.x,
          cp.y + Math.abs(Math.sin(elapsed * cheerSpeed + cp.phase)) * cheerAmp,
          cp.z
        );
        dummy.updateMatrix();
        crowdMesh.setMatrixAt(i, dummy.matrix);
      }
      crowdMesh.instanceMatrix.needsUpdate = true;

      // Animate Rain/Snow particles
      if (weatherMesh.visible) {
        const isSnow = curWeather === 'snow';
        for (let i = 0; i < WEATHER_COUNT; i++) {
          const wp = weatherPts[i];
          wp.y -= wp.speed * (isSnow ? 0.32 : 1.35) * dt;
          if (isSnow) wp.x += Math.sin(elapsed * 2 + i) * 0.7 * dt;
          if (wp.y < 0.2) wp.y = 17.5;
          dummy.position.set(wp.x, wp.y, wp.z);
          dummy.updateMatrix();
          weatherMesh.setMatrixAt(i, dummy.matrix);
        }
        weatherMesh.instanceMatrix.needsUpdate = true;
      }

      // 3D Instant Replay Playback
      if (s.replayPlaying && s.replayFrames.length > 0) {
        s.replayCursor += dt * 36;
        const idx = Math.floor(s.replayCursor);
        if (idx >= s.replayFrames.length) {
          s.replayPlaying = false;
          setIsReplaying(false);
          if (!s.ended) setBannerText('Live Match');
        } else {
          const rf = s.replayFrames[idx];
          ballGroup.position.set(rf.bx, rf.by, rf.bz);
          ballShadow.position.set(rf.bx, 0.02, rf.bz);
          for (let i = 0; i < Math.min(playerRigs.length, rf.units.length); i++) {
            const ru = rf.units[i];
            playerRigs[i].group.position.set(ru.x, 0, ru.z);
            playerRigs[i].group.rotation.y = ru.facing;
            playerRigs[i].group.rotation.z = ru.diveOffset;
          }
          camGoalPos.set(rf.bx * 0.7 - 7.5, 4.6, rf.bz * 0.6 + 9.2);
          camera.position.lerp(camGoalPos, 0.18);
          camTarget.set(rf.bx, Math.max(0.8, rf.by), rf.bz);
          camera.lookAt(camTarget);
          return;
        }
      }

      // Active Simulation when Playing
      if (shellStateRef.current === 'playing' && !s.ended && units.length === 10) {
        if (s.goalCelebration > 0) s.goalCelebration = Math.max(0, s.goalCelebration - dt);

        if (s.resetPause > 0) {
          s.resetPause = Math.max(0, s.resetPause - dt);
        } else {
          // Match Timer
          const prevTime = s.timeLeft;
          s.timeLeft = Math.max(0, s.timeLeft - dt);
          if (s.timeLeft <= 0 && prevTime > 0 && (!isMpMode || mpRoleRef.current === 'host')) {
            finishMatch(s.homeGoals, s.awayGoals);
            return;
          }

          // Shot Power Charge
          if (chargingShotRef.current) {
            chargeValRef.current = Math.min(1, chargeValRef.current + dt * 1.45);
          }

          // Controlled User Input Vector
          const keys = keysRef.current;
          let inX = joyVecRef.current.x;
          let inZ = joyVecRef.current.z;
          if (keys.has('w') || keys.has('arrowup')) inZ -= 1;
          if (keys.has('s') || keys.has('arrowdown')) inZ += 1;
          if (keys.has('a') || keys.has('arrowleft')) inX -= 1;
          if (keys.has('d') || keys.has('arrowright')) inX += 1;
          const inMag = Math.hypot(inX, inZ);
          if (inMag > 1) {
            inX /= inMag;
            inZ /= inMag;
          }

          const sprinting =
            (keys.has('shift') || touchSprintRef.current) && s.stamina > 6 && inMag > 0.1;
          if (sprinting) {
            s.stamina = Math.max(0, s.stamina - 24 * dt);
          } else {
            s.stamina = Math.min(100, s.stamina + 16 * dt);
          }

          const userUnit = units[s.controlledIdx];
          const mySide = userUnit.side;
          const attackSign = mySide === 'home' ? 1 : -1;
          const speedBoost = 0.85 + (userUnit.rating - 80) * 0.012;
          const moveSpeed = (sprinting ? 10.6 : 7.6) * speedBoost;

          userUnit.vx = inX * moveSpeed;
          userUnit.vz = inZ * moveSpeed;
          userUnit.x = THREE.MathUtils.clamp(
            userUnit.x + userUnit.vx * dt,
            -PITCH_HALF_LENGTH + 0.6,
            PITCH_HALF_LENGTH - 0.6
          );
          userUnit.z = THREE.MathUtils.clamp(
            userUnit.z + userUnit.vz * dt,
            -PITCH_HALF_WIDTH + 0.6,
            PITCH_HALF_WIDTH - 0.6
          );
          if (inMag > 0.12) {
            userUnit.facing = Math.atan2(inX, inZ);
          }

          // Dribble attraction when close to ball
          const distToBall = Math.hypot(s.ball.x - userUnit.x, s.ball.z - userUnit.z);
          const hasBall = distToBall < 1.35 && s.ball.y < 1.3;
          if (hasBall && !pendingActionRef.current) {
            const fx = Math.sin(userUnit.facing);
            const fz = Math.cos(userUnit.facing);
            const targetBx = userUnit.x + fx * 0.72;
            const targetBz = userUnit.z + fz * 0.72;
            s.ball.x += (targetBx - s.ball.x) * Math.min(1, dt * 11);
            s.ball.z += (targetBz - s.ball.z) * Math.min(1, dt * 11);
            s.ball.vx = userUnit.vx * 1.05;
            s.ball.vz = userUnit.vz * 1.05;
          }

          // Find Pass Target
          const myTeammates = units
            .map((u, idx) => ({ u, idx }))
            .filter(({ u, idx }) => u.side === mySide && idx !== s.controlledIdx)
            .map(({ u, idx }) => ({ index: idx, x: u.x, z: u.z, isGk: u.isGk }));

          const dirX = inMag > 0.15 ? inX : Math.sin(userUnit.facing);
          const dirZ = inMag > 0.15 ? inZ : Math.cos(userUnit.facing);
          const passTargetIdx = findBestPassTargetIndex(userUnit, dirX, dirZ, myTeammates);

          if (passTargetIdx !== null) {
            const pt = units[passTargetIdx];
            passRing.visible = true;
            passRing.position.set(pt.x, 0.03, pt.z);
          } else {
            passRing.visible = false;
          }

          // Handle User Discrete Action (Shoot / Pass / Tackle)
          let syncAction: string | undefined;
          const act = pendingActionRef.current;
          pendingActionRef.current = null;

          if (act === 'shoot') {
            const pwr = Math.max(0.28, chargeValRef.current);
            chargeValRef.current = 0;
            if (distToBall < 2.2) {
              const goalX = attackSign * PITCH_HALF_LENGTH;
              const aimZ =
                inMag > 0.2
                  ? THREE.MathUtils.clamp(inZ * GOAL_HALF_WIDTH * 1.05, -GOAL_HALF_WIDTH + 0.35, GOAL_HALF_WIDTH - 0.35)
                  : (Math.random() - 0.5) * 2.2;
              const dx = goalX - s.ball.x;
              const dz = aimZ - s.ball.z;
              const d = Math.hypot(dx, dz) || 1;
              const shotSpeed = 16.5 + pwr * 15.5;
              s.ball.vx = (dx / d) * shotSpeed;
              s.ball.vz = (dz / d) * shotSpeed;
              s.ball.vy = 2.6 + pwr * 5.2;
              s.ball.spinY = -inZ * 2.4;
              userUnit.kickAnim = 0.32;
              userUnit.facing = Math.atan2(dx, dz);
              sound.playHit();
              syncAction = 'kick';
              setBannerText(pwr > 0.72 ? 'THUNDERBOLT STRIKE!' : 'Shot Away!');
            }
          } else if (act === 'pass') {
            if (distToBall < 2.1 && passTargetIdx !== null) {
              const target = units[passTargetIdx];
              const dx = target.x - s.ball.x;
              const dz = target.z - s.ball.z;
              const d = Math.hypot(dx, dz) || 1;
              const passSpd = Math.min(20, Math.max(10.5, d * 1.35));
              s.ball.vx = (dx / d) * passSpd;
              s.ball.vz = (dz / d) * passSpd;
              s.ball.vy = 1.4;
              userUnit.kickAnim = 0.26;
              s.controlledIdx = passTargetIdx;
              s.passesCompleted += 1;
              sound.playClick();
              syncAction = 'kick';
              setControlledName(target.player.name);
              setBannerText(`Pass to ${target.player.name.split(' ').pop()}`);
            } else {
              // Switch to teammate closest to ball
              let bestIdx = s.controlledIdx;
              let bestD = Infinity;
              for (let i = 0; i < units.length; i++) {
                if (units[i].side !== mySide || units[i].isGk || i === s.controlledIdx) continue;
                const d = Math.hypot(units[i].x - s.ball.x, units[i].z - s.ball.z);
                if (d < bestD) {
                  bestD = d;
                  bestIdx = i;
                }
              }
              s.controlledIdx = bestIdx;
              setControlledName(units[bestIdx].player.name);
            }
          } else if (act === 'tackle') {
            userUnit.x = THREE.MathUtils.clamp(
              userUnit.x + Math.sin(userUnit.facing) * 1.8,
              -PITCH_HALF_LENGTH + 0.6,
              PITCH_HALF_LENGTH - 0.6
            );
            userUnit.z = THREE.MathUtils.clamp(
              userUnit.z + Math.cos(userUnit.facing) * 1.8,
              -PITCH_HALF_WIDTH + 0.6,
              PITCH_HALF_WIDTH - 0.6
            );
            userUnit.kickAnim = 0.35;
            if (Math.hypot(s.ball.x - userUnit.x, s.ball.z - userUnit.z) < 2.2) {
              s.ball.vx = Math.sin(userUnit.facing) * 9.5;
              s.ball.vz = Math.cos(userUnit.facing) * 9.5;
              s.ball.vy = 1.2;
              s.tacklesWon += 1;
              sound.playHit();
              syncAction = 'tackle';
              setBannerText('Clean Tackle!');
            }
          }

          // Authoritative AI + Ball Physics (Solo OR Multiplayer Host; Guest mirrors remote host + moves local player)
          const runAuthoritativeSim = !isMpMode || mpRoleRef.current === 'host';
          const remoteUnitIdx = isMpMode ? (mpRoleRef.current === 'host' ? 9 : 4) : -1;

          if (isMpMode && remoteUnitIdx >= 0) {
            const ru = units[remoteUnitIdx];
            ru.x += (s.remoteTargetX - ru.x) * Math.min(1, dt * 14);
            ru.z += (s.remoteTargetZ - ru.z) * Math.min(1, dt * 14);
            ru.facing = s.remoteFacing;
          }

          if (runAuthoritativeSim) {
            // Find closest non-GK AI chaser per side
            const findClosestAi = (side: 'home' | 'away') => {
              let best = -1;
              let minD = Infinity;
              for (let i = 0; i < units.length; i++) {
                if (units[i].side !== side || units[i].isGk || i === s.controlledIdx || i === remoteUnitIdx) {
                  continue;
                }
                const d = Math.hypot(units[i].x - s.ball.x, units[i].z - s.ball.z);
                if (d < minD) {
                  minD = d;
                  best = i;
                }
              }
              return best;
            };
            const homeChaser = findClosestAi('home');
            const awayChaser = findClosestAi('away');

            for (let i = 0; i < units.length; i++) {
              if (i === s.controlledIdx || i === remoteUnitIdx) continue;
              const u = units[i];
              u.tackleCooldown = Math.max(0, u.tackleCooldown - dt);

              if (u.isGk) {
                const gkX = u.side === 'home' ? -PITCH_HALF_LENGTH + 1.25 : PITCH_HALF_LENGTH - 1.25;
                const targetZ = THREE.MathUtils.clamp(
                  s.ball.z * 0.72,
                  -GOAL_HALF_WIDTH + 0.55,
                  GOAL_HALF_WIDTH - 0.55
                );
                const gkSpeed = 5.4 * keeperScaleRef.current;
                const dz = targetZ - u.z;
                u.z += Math.sign(dz) * Math.min(Math.abs(dz), gkSpeed * dt);
                u.x += (gkX - u.x) * Math.min(1, dt * 6);
                u.facing = u.side === 'home' ? Math.PI / 2 : -Math.PI / 2;

                // Keeper save or clear
                const distBall = Math.hypot(s.ball.x - u.x, s.ball.z - u.z);
                if (distBall < 1.25 && s.ball.y < GOAL_HEIGHT + 0.35 && u.tackleCooldown <= 0) {
                  u.tackleCooldown = 0.65;
                  u.diveOffset = Math.sign(s.ball.z - u.z) * 0.48;
                  const clearSign = u.side === 'home' ? 1 : -1;
                  s.ball.vx = clearSign * 14.5;
                  s.ball.vz = (Math.random() - 0.5) * 9;
                  s.ball.vy = 4.2;
                  sound.playHit();
                  setBannerText(`${u.player.name.split(' ').pop()} SAVE!`);
                } else {
                  u.diveOffset *= Math.exp(-6 * dt);
                }
                continue;
              }

              const isChaser = i === homeChaser || i === awayChaser;
              const aiAttackSign = u.side === 'home' ? 1 : -1;
              let tx = u.homeX + THREE.MathUtils.clamp(s.ball.x * 0.45, -7, 7);
              let tz = u.homeZ + THREE.MathUtils.clamp(s.ball.z * 0.35, -4, 4);

              if (isChaser) {
                tx = s.ball.x;
                tz = s.ball.z;
              }
              const dx = tx - u.x;
              const dz = tz - u.z;
              const d = Math.hypot(dx, dz);
              const spd = (isChaser ? 6.4 : 4.8) * (u.side === 'away' ? aiScaleRef.current : 0.96);
              if (d > 0.25) {
                u.vx = (dx / d) * spd;
                u.vz = (dz / d) * spd;
                u.x += u.vx * dt;
                u.z += u.vz * dt;
                u.facing = Math.atan2(u.vx, u.vz);
              }

              // AI kick / shoot / pass when reaching ball
              const distB = Math.hypot(s.ball.x - u.x, s.ball.z - u.z);
              if (distB < 1.15 && s.ball.y < 1.1 && u.tackleCooldown <= 0) {
                u.tackleCooldown = 0.68;
                u.kickAnim = 0.28;
                const oppGoalX = aiAttackSign * PITCH_HALF_LENGTH;
                const distToGoal = Math.abs(oppGoalX - u.x);
                if (distToGoal < 16.5) {
                  // AI shoots on goal
                  const aimZ = (Math.random() - 0.5) * (GOAL_HALF_WIDTH * 1.4);
                  const gdx = oppGoalX - s.ball.x;
                  const gdz = aimZ - s.ball.z;
                  const gd = Math.hypot(gdx, gdz) || 1;
                  const pwr = 15 + aiScaleRef.current * 6.5;
                  s.ball.vx = (gdx / gd) * pwr;
                  s.ball.vz = (gdz / gd) * pwr;
                  s.ball.vy = 2.8 + Math.random() * 2.2;
                  sound.playHit();
                } else {
                  // AI advances or passes forward
                  s.ball.vx = aiAttackSign * (11 + Math.random() * 4);
                  s.ball.vz = (Math.random() - 0.5) * 6.5;
                  s.ball.vy = 1.1;
                }
              }
            }

            // Step Ball Physics
            const outcome = stepFootballBall(s.ball, dt, curWeather);
            if (outcome.hitWoodwork) {
              sound.playTick();
              setBannerText('OFF THE POST!');
            }

            // Training target ring bonus check
            if (
              modeRef.current === 'training' &&
              s.ball.x > PITCH_HALF_LENGTH - 0.8 &&
              Math.hypot(s.ball.y - 1.35, s.ball.z - s.targetRingZ) < 1.05
            ) {
              s.trainingPts += 150;
              setTrainingPts(s.trainingPts);
              setBannerText('BULLSEYE TARGET +150 PTS!');
            }

            if (outcome.scoredBy) {
              if (outcome.scoredBy === 'home') s.homeGoals += 1;
              else s.awayGoals += 1;
              s.goalCelebration = 2.4;
              setHomeGoals(s.homeGoals);
              setAwayGoals(s.awayGoals);
              sound.playWin();
              const scorerClub = outcome.scoredBy === 'home' ? leftClub : rightClub;
              setBannerText(`GOAL! ${scorerClub.name}!`);

              if (mpRoomRef.current && mpRoleRef.current === 'host') {
                mpRef.current.sendAction({
                  type: 'football:goal',
                  scorerRole: outcome.scoredBy === 'home' ? 'host' : 'guest',
                });
              }

              triggerInstantReplay();
              resetPositionsForKickoff(units, s.ball);
              s.resetPause = 1.4;
            }
          } else {
            // Guest softly steps ball between host packets
            stepFootballBall(s.ball, dt * 0.85, curWeather);
          }

          // Broadcast multiplayer sync (~20Hz)
          if (mpRoomRef.current) {
            s.syncAccum += dt;
            if (s.syncAccum >= 0.05 || syncAction) {
              s.syncAccum = 0;
              const isHost = mpRoleRef.current === 'host';
              mpRef.current.sendAction({
                type: 'football:sync',
                px: userUnit.x,
                pz: userUnit.z,
                facing: userUnit.facing,
                ...(isHost || syncAction
                  ? {
                      bx: s.ball.x,
                      by: s.ball.y,
                      bz: s.ball.z,
                      bvx: s.ball.vx,
                      bvy: s.ball.vy,
                      bvz: s.ball.vz,
                      action: syncAction,
                    }
                  : {}),
              });
            }
          }

          // Save snapshot to Instant Replay ring buffer
          s.replayBuffer.push({
            bx: s.ball.x,
            by: s.ball.y,
            bz: s.ball.z,
            units: units.map((u) => ({
              x: u.x,
              z: u.z,
              facing: u.facing,
              diveOffset: u.diveOffset,
            })),
          });
          if (s.replayBuffer.length > 180) {
            s.replayBuffer.shift();
          }
        }

        // Throttled HUD state sync (<= 10Hz)
        s.hudAccum += dt;
        if (s.hudAccum >= 0.12) {
          s.hudAccum = 0;
          setTimeLeft(Math.ceil(s.timeLeft));
          setStamina(Math.round(s.stamina));
          setShotCharge(Math.round(chargeValRef.current * 100));
        }
      }

      // Sync 3D Meshes to Simulation State
      if (units.length === 10) {
        for (let i = 0; i < 10; i++) {
          const u = units[i];
          const rig = playerRigs[i];
          rig.group.position.set(u.x, 0, u.z);
          rig.group.rotation.y = u.facing;
          rig.group.rotation.z = u.diveOffset;

          const spd = Math.hypot(u.vx, u.vz);
          const stride = spd > 0.4 ? Math.sin(elapsed * 12 + i) * 0.55 : 0;
          u.kickAnim = Math.max(0, u.kickAnim - dt);
          rig.leftLeg.rotation.x = stride;
          rig.rightLeg.rotation.x = u.kickAnim > 0 ? -1.05 : -stride;
          rig.leftArm.rotation.x = -stride * 0.6;
          rig.rightArm.rotation.x = stride * 0.6;
        }
        const cu = units[s.controlledIdx];
        activeRing.position.set(cu.x, 0.03, cu.z);
      }

      ballGroup.position.set(s.ball.x, s.ball.y, s.ball.z);
      ballGroup.rotation.z -= s.ball.vx * dt * 2.2;
      ballGroup.rotation.x += s.ball.vz * dt * 2.2;
      ballShadow.position.set(s.ball.x, 0.02, s.ball.z);

      // Smooth Broadcast Camera tracking the ball & action
      const desiredCamX = THREE.MathUtils.clamp(s.ball.x * 0.55, -13, 13);
      const desiredCamZ = THREE.MathUtils.clamp(21 + s.ball.z * 0.35, 16, 28);
      camGoalPos.set(desiredCamX, 16.5, desiredCamZ);
      camera.position.lerp(camGoalPos, 0.08);
      camTarget.lerp(
        new THREE.Vector3(THREE.MathUtils.clamp(s.ball.x * 0.72, -16, 16), 0.9, s.ball.z * 0.45),
        0.12
      );
      camera.lookAt(camTarget);
    });

    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', onResize);
      studio.dispose();
    };
  }, [finishMatch, isMpMode, leftClub, resetPositionsForKickoff, rightClub, triggerInstantReplay]);

  // Joystick pointer handlers
  const joyPadRef = useRef<HTMLDivElement | null>(null);
  const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const updateJoystick = (clientX: number, clientY: number) => {
    const el = joyPadRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(maxR, dist);
    const ang = Math.atan2(dy, dx);
    const nx = dist > 4 ? (Math.cos(ang) * clamped) / maxR : 0;
    const ny = dist > 4 ? (Math.sin(ang) * clamped) / maxR : 0;
    joyVecRef.current = { x: nx, z: ny };
    setJoyKnob({ x: nx * 24, y: ny * 24 });
  };

  const handleStart = () => {
    if (mode === 'tournament' && (!tournament || tournament.champion || tournament.eliminated)) {
      setTournament(createTournamentBracket('football', userTeam));
    }
    resetFullMatch();
    setShellState('playing');
  };

  const handleRestart = () => {
    if (mpRoom && mpRole === 'host') {
      mp.rematch();
    }
    resetFullMatch();
    setShellState('playing');
  };

  const handleNextLevel = () => {
    const next = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(next);
    setTimeout(() => {
      resetFullMatch();
      setShellState('playing');
    }, 30);
  };

  const myLineupPreview = buildUserFive();
  const squadOvr = computeSquadOverall(myLineupPreview, career);

  const hudContent = (
    <div className="flex items-center gap-2 sm:gap-3.5 text-xs font-mono-tabular whitespace-nowrap overflow-x-auto">
      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#17171A] text-white font-bold">
        <span>{leftClub.shortName}</span>
        <span className="text-[#FACC15] text-sm">
          {homeGoals} – {awayGoals}
        </span>
        <span>{rightClub.shortName}</span>
      </div>
      <span className="font-bold text-[#17171A]">{timeLeft}s</span>
      {mode === 'training' && (
        <span className="font-bold text-[#15803D]">Target {trainingPts}</span>
      )}
      <span className="hidden lg:inline-flex items-center gap-1 text-[#5F5E5B]">
        <Coins className="w-3.5 h-3.5 text-[#D97706]" />
        <strong className="text-[#17171A]">{career.coins}</strong>
      </span>
      <span className="hidden lg:inline text-[#15803D] font-bold">Lv {career.managerLevel}</span>
    </div>
  );

  const titleSetupContent = (
    <div className="space-y-3 text-left">
      {/* Manager Profile + Club / Auction / Transfers / Daily Challenges CTA Bar */}
      <div className="bg-[#17171A] text-white rounded-xl p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="inline-flex items-center gap-1 font-bold text-[#FACC15]">
            <Coins className="w-3.5 h-3.5" /> {career.coins} Coins
          </span>
          <span className="font-mono-tabular text-slate-200">
            Manager Lv {career.managerLevel} ({career.xp} XP)
          </span>
          <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold">
            Squad {squadOvr} OVR
          </span>
          <span className="text-slate-300 hidden sm:inline">
            Career W/D/L: {career.careerWins}/{career.careerDraws}/{career.careerLosses} ·{' '}
            {career.trophies} Cups
          </span>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-open-football-auction="true"
            onClick={() => {
              setClubHubTab('auction');
              setClubHubOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Gavel className="w-3.5 h-3.5" />
            <span>3D Auction &amp; Transfers</span>
          </button>
          <button
            type="button"
            data-open-football-challenges="true"
            onClick={() => {
              setClubHubTab('challenges');
              setClubHubOpen(true);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
          >
            <Award className="w-3.5 h-3.5" />
            <span>Challenges</span>
          </button>
        </div>
      </div>

      {/* 6 Football Game Modes */}
      <div>
        <div className="text-[11px] font-bold uppercase tracking-wider text-[#5F5E5B] mb-1.5">
          Game Mode
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
          {(
            [
              { id: 'quick', label: 'Quick Match', sub: `Level ${selectedLevel}/200` },
              { id: 'career', label: 'Career Mode', sub: `Matchday ${career.matchday}` },
              { id: 'ultimate', label: 'Ultimate Squad', sub: `Starting 5 (${squadOvr})` },
              { id: 'tournament', label: 'Tournament Cup', sub: '3-Round Knockout' },
              { id: 'training', label: 'Training Drills', sub: 'Target Shooting' },
              { id: 'multiplayer', label: 'Multiplayer 2P', sub: 'Live Online Code' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              data-fb-mode={m.id}
              onClick={() => {
                setMode(m.id);
                if (m.id === 'tournament' && !tournament) {
                  setTournament(createTournamentBracket('football', userTeam));
                }
              }}
              className={`px-2.5 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-[#17171A] text-white border-[#17171A]'
                  : 'bg-[#F7F6F2] text-[#17171A] border-[#E4E2DC] hover:bg-[#ECEAE3]'
              }`}
            >
              <div className="text-xs font-extrabold leading-tight">{m.label}</div>
              <div
                className={`text-[10px] mt-0.5 ${
                  mode === m.id ? 'text-slate-300' : 'text-[#5F5E5B]'
                }`}
              >
                {m.sub}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Quick Match Level Selector */}
      {mode === 'quick' && (
        <div className="flex items-center justify-between gap-3 bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl px-3 py-2">
          <div>
            <div className="text-xs font-bold text-[#17171A]">
              Level {selectedLevel} · {baseLevelCfg.tierName}
            </div>
            <div className="text-[11px] text-[#5F5E5B]">
              Match {baseLevelCfg.matchSeconds}s · Goal Target {baseLevelCfg.goalTarget} · Opponent{' '}
              {rivalTeam.name}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedLevel((l) => Math.max(1, l - 1))}
              className="w-8 h-8 rounded-lg bg-white border border-[#E4E2DC] text-xs font-bold cursor-pointer"
            >
              -
            </button>
            <button
              type="button"
              onClick={() => setSelectedLevel((l) => Math.min(ARCADE_MAX_LEVEL, l + 1))}
              className="w-8 h-8 rounded-lg bg-white border border-[#E4E2DC] text-xs font-bold cursor-pointer"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Club & Captain Selection + Weather & Stadium */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-2.5">
          <div className="text-[11px] font-bold text-[#5F5E5B] mb-1.5 flex items-center justify-between">
            <span>Select Club ({FOOTBALL_TEAMS.length} Clubs)</span>
            <span className="text-[#15803D] font-bold">{userTeam.shortName}</span>
          </div>
          <div className="grid grid-cols-3 gap-1">
            {FOOTBALL_TEAMS.map((club) => (
              <button
                key={club.id}
                type="button"
                data-fb-club={club.id}
                onClick={() => handleSelectClub(club.id)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border truncate cursor-pointer ${
                  selectedTeamId === club.id
                    ? 'bg-[#17171A] text-white border-[#17171A]'
                    : 'bg-white text-[#17171A] border-[#E4E2DC]'
                }`}
              >
                {club.shortName}
              </button>
            ))}
          </div>
          <div className="mt-2">
            <div className="text-[10px] font-semibold text-[#5F5E5B] mb-1">Lead Striker</div>
            <select
              value={selectedPlayerId}
              onChange={(e) => setSelectedPlayerId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#E4E2DC] text-xs font-semibold text-[#17171A]"
            >
              {userTeam.players.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.role} · {computeFootballPlayerRating(p, career)} OVR)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-2.5 space-y-2">
          <div>
            <div className="text-[11px] font-bold text-[#5F5E5B] mb-1">Weather Conditions</div>
            <div className="grid grid-cols-4 gap-1">
              {(['clear', 'night', 'rain', 'snow'] as const).map((w) => (
                <button
                  key={w}
                  type="button"
                  data-fb-weather={w}
                  onClick={() => setWeather(w)}
                  className={`px-1.5 py-1.5 rounded-lg text-[10px] font-bold border capitalize cursor-pointer ${
                    weather === w
                      ? 'bg-[#15803D] text-white border-[#15803D]'
                      : 'bg-white text-[#17171A] border-[#E4E2DC]'
                  }`}
                >
                  {w}
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-bold text-[#5F5E5B] mb-1">3D Stadium</div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'ama_arena', label: 'AMA Arena' },
                  { id: 'continental_bowl', label: 'Bowl' },
                  { id: 'alpine_park', label: 'Alpine' },
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  type="button"
                  onClick={() => setStadium(st.id)}
                  className={`px-1.5 py-1.5 rounded-lg text-[10px] font-bold border truncate cursor-pointer ${
                    stadium === st.id
                      ? 'bg-[#17171A] text-white border-[#17171A]'
                      : 'bg-white text-[#17171A] border-[#E4E2DC]'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Tournament Bracket Banner */}
      {mode === 'tournament' && tournament && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 flex items-center justify-between gap-2 text-xs">
          <div className="inline-flex items-center gap-2 font-bold text-emerald-950">
            <Trophy className="w-4 h-4 text-[#D97706]" />
            <span>
              Round {tournament.currentRound}/3 · vs {rivalTeam.name}
            </span>
          </div>
          <span className="text-[11px] font-semibold text-emerald-800">
            {tournament.champion ? 'Champion!' : 'Knockout Match'}
          </span>
        </div>
      )}

      {/* Multiplayer 2P Lobby Panel */}
      {mode === 'multiplayer' && (
        <MultiplayerLobbyPanel
          sport="football"
          accentColor={game.accentColor}
          mp={mp}
          settings={mpSettings}
          onChangeSettings={setMpSettings}
          selectedTeamId={selectedTeamId}
          selectedPlayerId={selectedPlayerId}
          selectedPlayerName={activeStar.name}
          initialRoomCode={initialRoomCode}
        />
      )}
    </div>
  );

  return (
    <>
      <GameShell
        game={game}
        shellState={shellState}
        bestScore={bestScore}
        muted={muted}
        onToggleMute={onToggleMute}
        onStart={handleStart}
        onPauseToggle={() =>
          setShellState((st) => (st === 'playing' ? 'paused' : st === 'paused' ? 'playing' : st))
        }
        onRestart={handleRestart}
        onNextLevel={handleNextLevel}
        onBackToHub={onBackToHub}
        summary={summary}
        hudContent={hudContent}
        titleSetupContent={titleSetupContent}
        hideTitleStart={mode === 'multiplayer'}
      >
        <div className="w-full max-w-5xl flex flex-col gap-2.5">
          {/* 3D Stadium Pitch Viewport */}
          <div className="relative w-full aspect-[16/10] sm:aspect-[16/9] min-h-[260px] bg-[#0B132B] border border-[#E4E2DC] rounded-2xl overflow-hidden shadow-sm">
            <div ref={mountRef} className="w-full h-full" />

            {/* Top Broadcast Scoreboard & Callout (Solid background, zero backdrop-blur) */}
            <div className="absolute top-2.5 left-2.5 right-2.5 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
              <div className="px-3 py-1.5 rounded-xl bg-[#17171A]/95 border border-slate-700 text-white flex items-center gap-2.5 text-xs font-mono-tabular">
                <span className="font-extrabold" style={{ color: leftClub.accentColor }}>
                  {leftClub.shortName}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-800 font-extrabold text-sm text-white">
                  {homeGoals} - {awayGoals}
                </span>
                <span className="font-extrabold" style={{ color: rightClub.accentColor }}>
                  {rightClub.shortName}
                </span>
                <span className="text-[#FACC15] font-bold pl-1 border-l border-slate-700">
                  {timeLeft}s
                </span>
              </div>

              <div className="flex items-center gap-1.5 pointer-events-auto">
                <div className="px-3 py-1.5 rounded-xl bg-[#17171A]/95 border border-slate-700 text-white text-[11px] font-bold">
                  {isReplaying ? 'REPLAY CAM' : bannerText}
                </div>
                {isReplaying ? (
                  <button
                    type="button"
                    data-skip-replay="true"
                    onClick={skipReplay}
                    className="px-2.5 py-1.5 rounded-xl bg-[#E54826] text-white text-[11px] font-bold cursor-pointer"
                  >
                    Skip Replay
                  </button>
                ) : (
                  <button
                    type="button"
                    data-trigger-replay="true"
                    onClick={triggerInstantReplay}
                    title="Instant 3D Replay [R]"
                    className="px-2.5 py-1.5 rounded-xl bg-[#17171A]/95 border border-slate-700 hover:bg-slate-800 text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Film className="w-3.5 h-3.5 text-[#FACC15]" />
                    <span className="hidden sm:inline">Replay</span>
                  </button>
                )}
              </div>
            </div>

            {/* Bottom-Left Active Player + Stamina + Shot Power Meter */}
            <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-end justify-between gap-2 pointer-events-none">
              <div className="px-3 py-2 rounded-xl bg-[#17171A]/95 border border-slate-700 text-white text-[11px] space-y-1 min-w-[148px]">
                <div className="font-bold truncate text-emerald-400">{controlledName}</div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-300 w-10">STAM</span>
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${stamina}%` }}
                    />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-300 w-10">SHOT</span>
                  <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#FACC15]"
                      style={{ width: `${shotCharge}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#17171A]/95 border border-slate-700 text-[11px] text-slate-200 font-mono-tabular">
                <span>WASD Move</span>
                <span>·</span>
                <span>Shift Sprint</span>
                <span>·</span>
                <span>K Pass</span>
                <span>·</span>
                <span>Space Shoot</span>
                <span>·</span>
                <span>L Tackle</span>
              </div>
            </div>
          </div>

          {/* Interactive Action & Touch Controls Bar (Works smoothly on Mobile, Tablet & Mouse) */}
          <div className="bg-white border border-[#E4E2DC] rounded-2xl p-2.5 sm:p-3 flex items-center justify-between gap-3">
            {/* Virtual Analog Stick */}
            <div className="flex items-center gap-2.5">
              <div
                ref={joyPadRef}
                data-football-joystick="true"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  updateJoystick(e.clientX, e.clientY);
                }}
                onPointerMove={(e) => {
                  if (e.buttons > 0 || e.pressure > 0) {
                    updateJoystick(e.clientX, e.clientY);
                  }
                }}
                onPointerUp={() => {
                  joyVecRef.current = { x: 0, z: 0 };
                  setJoyKnob({ x: 0, y: 0 });
                }}
                onPointerCancel={() => {
                  joyVecRef.current = { x: 0, z: 0 };
                  setJoyKnob({ x: 0, y: 0 });
                }}
                className="relative w-20 h-20 rounded-full bg-[#F7F6F2] border-2 border-[#D4D1C8] flex items-center justify-center touch-none select-none shrink-0 cursor-grab"
              >
                <div
                  className="w-8 h-8 rounded-full bg-[#17171A] shadow-sm pointer-events-none transition-transform duration-75"
                  style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }}
                />
              </div>

              <div className="hidden sm:block text-xs text-[#5F5E5B]">
                <div className="font-bold text-[#17171A]">
                  {mode === 'ultimate'
                    ? 'Ultimate Squad XI'
                    : mode === 'training'
                      ? 'Target Drill Mode'
                      : `${userTeam.name} vs ${rivalTeam.shortName}`}
                </div>
                <div className="text-[11px] flex items-center gap-2 mt-0.5">
                  <span className="capitalize">{activeWeather} Pitch</span>
                  <span>·</span>
                  <span>{career.coins} Coins</span>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={() => {
                      if (shellState === 'playing') setShellState('paused');
                      setClubHubTab('squad');
                      setClubHubOpen(true);
                    }}
                    className="text-[#15803D] font-bold underline cursor-pointer"
                  >
                    Squad &amp; Market
                  </button>
                </div>
              </div>
            </div>

            {/* Tactile Action Buttons (Sprint, Pass, Shoot, Tackle) */}
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              <button
                type="button"
                onPointerDown={() => {
                  touchSprintRef.current = true;
                }}
                onPointerUp={() => {
                  touchSprintRef.current = false;
                }}
                onPointerLeave={() => {
                  touchSprintRef.current = false;
                }}
                className="min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#F7F6F2] active:bg-[#17171A] active:text-white border border-[#E4E2DC] text-[#17171A] text-xs font-extrabold flex flex-col items-center justify-center touch-manipulation cursor-pointer"
              >
                <Zap className="w-4 h-4 mb-0.5 text-amber-600" />
                <span>Sprint</span>
              </button>

              <button
                type="button"
                data-fb-pass="true"
                onClick={performPass}
                className="min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#2563EB] hover:bg-[#1D4ED8] active:scale-95 text-white text-xs font-extrabold flex flex-col items-center justify-center touch-manipulation cursor-pointer"
              >
                <Users className="w-4 h-4 mb-0.5" />
                <span>Pass</span>
              </button>

              <button
                type="button"
                data-fb-shoot="true"
                onPointerDown={beginShotCharge}
                onPointerUp={releaseShotCharge}
                onPointerCancel={releaseShotCharge}
                onClick={() => {
                  if (!chargingShotRef.current) {
                    chargeValRef.current = Math.max(0.55, chargeValRef.current);
                    pendingActionRef.current = 'shoot';
                  }
                }}
                className="min-h-[48px] px-2.5 sm:px-4 py-2 rounded-xl bg-[#15803D] hover:bg-[#166534] active:scale-95 text-white text-xs font-extrabold flex flex-col items-center justify-center touch-manipulation cursor-pointer"
              >
                <Sparkles className="w-4 h-4 mb-0.5" />
                <span>Shoot</span>
              </button>

              <button
                type="button"
                data-fb-tackle="true"
                onClick={performTackle}
                className="min-h-[48px] px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#E54826] hover:bg-[#C93B1B] active:scale-95 text-white text-xs font-extrabold flex flex-col items-center justify-center touch-manipulation cursor-pointer"
              >
                <Shield className="w-4 h-4 mb-0.5" />
                <span>Tackle</span>
              </button>
            </div>
          </div>
        </div>
      </GameShell>

      {clubHubOpen && (
        <FootballAuction3DModal
          initialTab={clubHubTab}
          auction={auctionState}
          career={career}
          onUpdateAuction={setAuctionState}
          onUpdateCareer={updateCareer}
          onClose={() => setClubHubOpen(false)}
        />
      )}
    </>
  );
};
