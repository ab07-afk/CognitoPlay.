import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { SportsSetupPanel } from '../components/SportsSetupPanel';
import { getGameById } from '../data/gameCatalog';
import { DARTS_TEAMS, getDefaultOpponentTeam, getTeamById } from '../data/sportsTeams';
import { evaluateDartThrow } from '../logic/arcadePhysics';
import { advanceTournamentBracket, createTournamentBracket } from '../logic/auctionLogic';
import { ARCADE_MAX_LEVEL, getDartsLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import { DEFAULT_MULTIPLAYER_SETTINGS } from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
  createDartboardTexture,
  createDrawLoop,
  createHardwoodTexture,
  createStudioContext,
} from '../three/threeUtils';
import type {
  GameShellState,
  MultiplayerSettings,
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

interface DartFlyState {
  active: boolean;
  t: number;
  startX: number;
  startY: number;
  startZ: number;
  targetNormX: number;
  targetNormY: number;
}

export const DartTargetGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('darts');
  const [matchMode, setMatchMode] = useState<SportsMatchMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  const [selectedTeamId, setSelectedTeamId] = useState(DARTS_TEAMS[0].id);
  const userTeam = getTeamById('darts', selectedTeamId);
  const [selectedPlayerId, setSelectedPlayerId] = useState(userTeam.players[0].id);
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    const nextTeam = getTeamById('darts', teamId);
    setSelectedPlayerId(nextTeam.players[0].id);
  };

  const mpRoom = matchMode === 'multiplayer' && mp.room?.sport === 'darts' ? mp.room : null;
  const mpRole = mp.role;

  const baseLevelCfg = getDartsLevelConfig(
    matchMode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 45
        : tournament.currentRound === 2
          ? 100
          : 165
      : matchMode === 'practice'
        ? 10
        : selectedLevel
  );

  const levelCfg = mpRoom
    ? {
        ...baseLevelCfg,
        dartCount: mpRoom.settings.dartsCount,
        swayAmp:
          mpRoom.settings.dartsSway === 'pro'
            ? 0.28
            : mpRoom.settings.dartsSway === 'medium'
              ? 0.18
              : 0.09,
        swaySpeed:
          mpRoom.settings.dartsSway === 'pro'
            ? 2.2
            : mpRoom.settings.dartsSway === 'medium'
              ? 1.65
              : 1.15,
      }
    : baseLevelCfg;
  const levelCfgRef = useRef(levelCfg);
  levelCfgRef.current = levelCfg;

  const rivalTeam = mpRoom
    ? getTeamById(
        'darts',
        mpRole === 'host'
          ? mpRoom.guest?.teamId ?? DARTS_TEAMS[1].id
          : mpRoom.host.teamId
      )
    : matchMode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('darts', selectedTeamId, selectedLevel)
      : getDefaultOpponentTeam('darts', selectedTeamId, selectedLevel);

  const activePlayer =
    userTeam.players.find((p) => p.id === selectedPlayerId) ?? userTeam.players[0];
  const rivalPlayer = rivalTeam.players[0];

  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [score, setScore] = useState(0);
  const [dartsLeft, setDartsLeft] = useState(levelCfg.dartCount);
  const [waitingRival, setWaitingRival] = useState(false);
  const [lastHit, setLastHit] = useState('Aim at Triple 20 or Bullseye!');
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const shellStateRef = useRef(shellState);
  shellStateRef.current = shellState;
  const matchModeRef = useRef(matchMode);
  matchModeRef.current = matchMode;
  const tournamentRef = useRef(tournament);
  tournamentRef.current = tournament;
  const mpRef = useRef(mp);
  mpRef.current = mp;
  const mpRoomRef = useRef(mpRoom);
  mpRoomRef.current = mpRoom;

  const playerVisualRef = useRef({
    primary: userTeam.primaryColor,
    secondary: userTeam.secondaryColor,
    skin: activePlayer.skinTone,
    hair: activePlayer.hairColor,
    precision: activePlayer.precisionStat,
  });
  playerVisualRef.current = {
    primary: userTeam.primaryColor,
    secondary: userTeam.secondaryColor,
    skin: activePlayer.skinTone,
    hair: activePlayer.hairColor,
    precision: activePlayer.precisionStat,
  };

  const simRef = useRef({
    score: 0,
    dartsLeft: levelCfg.dartCount,
    dartsThrown: 0,
    triples: 0,
    bulls: 0,
    aimX: 0,
    aimY: 0,
    manualOffsetX: 0,
    manualOffsetY: 0,
    throwAnim: 0,
    ended: false,
  });

  const dartFlyRef = useRef<DartFlyState>({
    active: false,
    t: 0,
    startX: 0,
    startY: 0,
    startZ: 0,
    targetNormX: 0,
    targetNormY: 0,
  });

  const stuckDartsRef = useRef<Array<{ x: number; y: number }>>([]);

  const resetArena = useCallback((overrideCfg = levelCfgRef.current) => {
    simRef.current = {
      score: 0,
      dartsLeft: overrideCfg.dartCount,
      dartsThrown: 0,
      triples: 0,
      bulls: 0,
      aimX: 0,
      aimY: 0,
      manualOffsetX: 0,
      manualOffsetY: 0,
      throwAnim: 0,
      ended: false,
    };
    dartFlyRef.current.active = false;
    stuckDartsRef.current = [];
    setScore(0);
    setDartsLeft(overrideCfg.dartCount);
    setWaitingRival(false);
    setLastHit('Aim at Triple 20 or Bullseye!');
    setSummary(null);
  }, []);

  const finishMatch = useCallback(
    (finalScore: number, dartsThrown: number, triples: number, bulls: number) => {
      if (simRef.current.ended) return;
      simRef.current.ended = true;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;

      if (mode === 'multiplayer' && mpRoomRef.current) {
        setWaitingRival(true);
        setLastHit('All darts thrown! Waiting for rival...');
        mpRef.current.sendAction({
          type: 'player:progress',
          score: finalScore,
          secondaryStat: `${dartsThrown} darts`,
          finished: true,
        });
        return;
      }

      const won = mode === 'practice' ? true : finalScore >= cfg.targetScore;
      if (won) sound.playWin();
      else sound.playLose();

      if (mode === 'tournament' && tournamentRef.current) {
        const updated = advanceTournamentBracket(
          tournamentRef.current,
          won,
          finalScore,
          cfg.targetScore
        );
        setTournament(updated);
        onFinishRun(finalScore, won, cfg.level);
        const matchObj = updated.matches[tournamentRef.current.currentRound - 1];
        setSummary({
          won,
          headline: updated.champion
            ? `${userTeam.shortName} Win the World Darts Cup!`
            : won
              ? `${matchObj.roundName} Cleared!`
              : `Eliminated in ${matchObj.roundName}`,
          subline: `${activePlayer.name} scored ${finalScore} vs ${rivalPlayer.name} (${cfg.targetScore}).`,
          score: finalScore,
          canAdvanceLevel: won && !updated.champion,
          nextLevelLabel: `Play Round ${updated.currentRound}`,
          stats: [
            { label: 'Score', value: finalScore },
            { label: 'Triples', value: triples },
            { label: 'Bulls', value: bulls },
          ],
        });
        setShellState('gameover');
        return;
      }

      onFinishRun(finalScore, won, cfg.level);
      const canNext = mode === 'quick' && won && cfg.level < ARCADE_MAX_LEVEL;
      setSummary({
        won,
        headline: won ? `Level ${cfg.level} Checkout!` : 'Short of Target Score',
        subline: `${activePlayer.name} scored ${finalScore} in ${dartsThrown} darts (Target ${cfg.targetScore}).`,
        score: finalScore,
        canAdvanceLevel: canNext,
        nextLevelLabel: canNext ? `Level ${cfg.level + 1}` : undefined,
        stats: [
          { label: 'Score', value: finalScore },
          { label: 'Triples', value: triples },
          { label: 'Bulls', value: bulls },
        ],
      });
      setShellState('gameover');
    },
    [activePlayer.name, onFinishRun, rivalPlayer.name, userTeam.shortName]
  );

  // Sync MP room start & completion
  const mpDoneRef = useRef(false);
  useEffect(() => {
    if (matchMode !== 'multiplayer' || !mpRoom) return;
    if (mpRoom.status === 'playing' && shellState !== 'playing') {
      mpDoneRef.current = false;
      resetArena({
        ...baseLevelCfg,
        dartCount: mpRoom.settings.dartsCount,
        swayAmp:
          mpRoom.settings.dartsSway === 'pro'
            ? 0.28
            : mpRoom.settings.dartsSway === 'medium'
              ? 0.18
              : 0.09,
        swaySpeed:
          mpRoom.settings.dartsSway === 'pro'
            ? 2.2
            : mpRoom.settings.dartsSway === 'medium'
              ? 1.65
              : 1.15,
      });
      setShellState('playing');
    }

    if (mpRoom.status === 'finished' && !mpDoneRef.current) {
      mpDoneRef.current = true;
      setWaitingRival(false);
      const myScore = mpRole === 'host' ? mpRoom.host.score : mpRoom.guest?.score ?? 0;
      const oppScore = mpRole === 'host' ? mpRoom.guest?.score ?? 0 : mpRoom.host.score;
      const oppName = mpRole === 'host' ? mpRoom.guest?.name ?? 'Rival' : mpRoom.host.name;
      const won = mpRoom.winnerRole === mpRole;
      const tie = mpRoom.winnerRole === 'tie';
      if (won) sound.playWin();
      else sound.playLose();
      onFinishRun(myScore, won, selectedLevel);
      setSummary({
        won,
        headline: tie ? 'Match Tied!' : won ? 'Oche Victory!' : `${oppName} Won!`,
        subline: `Final Score: You ${myScore} – ${oppScore} ${oppName}`,
        score: myScore,
        stats: [
          { label: 'Your Score', value: myScore },
          { label: 'Rival Score', value: oppScore },
          { label: 'Darts', value: mpRoom.settings.dartsCount },
        ],
      });
      setShellState('gameover');
    }
  }, [baseLevelCfg, matchMode, mpRole, mpRoom, onFinishRun, resetArena, selectedLevel, shellState]);

  useEffect(() => {
    return mp.subscribeEvents((ev) => {
      if (ev.type === 'dart:throw') {
        setLastHit(`Rival threw ${ev.label} (+${ev.pts})`);
      }
    });
  }, [mp]);

  const throwDart = useCallback(() => {
    if (shellStateRef.current !== 'playing') return;
    if (dartFlyRef.current.active || simRef.current.ended) return;
    const mode = matchModeRef.current;
    if (mode !== 'practice' && simRef.current.dartsLeft <= 0) return;

    const sim = simRef.current;
    sim.throwAnim = 1.0;

    const spread = Math.max(0.012, 0.055 / playerVisualRef.current.precision);
    const nx = THREE.MathUtils.clamp(sim.aimX + (Math.random() - 0.5) * spread, -1.12, 1.12);
    const ny = THREE.MathUtils.clamp(sim.aimY + (Math.random() - 0.5) * spread, -1.12, 1.12);

    dartFlyRef.current = {
      active: true,
      t: 0,
      startX: -0.65,
      startY: 1.55,
      startZ: 3.1,
      targetNormX: nx,
      targetNormY: ny,
    };
    sound.playTick();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellStateRef.current !== 'playing') return;
      const step = 0.14;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        simRef.current.manualOffsetX = THREE.MathUtils.clamp(simRef.current.manualOffsetX - step, -0.9, 0.9);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        simRef.current.manualOffsetX = THREE.MathUtils.clamp(simRef.current.manualOffsetX + step, -0.9, 0.9);
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        simRef.current.manualOffsetY = THREE.MathUtils.clamp(simRef.current.manualOffsetY + step, -0.9, 0.9);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        simRef.current.manualOffsetY = THREE.MathUtils.clamp(simRef.current.manualOffsetY - step, -0.9, 0.9);
      } else if (e.key === ' ') {
        e.preventDefault();
        throwDart();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [throwDart]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x161922,
      fogNear: 12,
      fogFar: 36,
      fov: 44,
      testId: 'darts-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;
    camera.position.set(0.35, 1.85, 5.25);
    camera.lookAt(0, 1.72, -1.5);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [2.5, 4.5, 4.5],
      keyColor: 0xfff1d6,
      keyIntensity: 2.6,
      skyColor: 0x93c5fd,
      groundColor: 0x1e293b,
      hemiIntensity: 1.0,
      shadowBounds: 7,
    });

    const boardSpot = new THREE.SpotLight(0xfef9c3, 14, 14, Math.PI / 5, 0.45);
    boardSpot.position.set(0, 3.6, 1.4);
    boardSpot.target.position.set(0, 1.73, -1.8);
    scene.add(boardSpot, boardSpot.target);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 18),
      new THREE.MeshStandardMaterial({
        map: createHardwoodTexture(maxAnisotropy),
        roughness: 0.48,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const oche = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.03, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    oche.position.set(0, 0.025, 2.75);
    scene.add(oche);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(11, 5.5, 0.25),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    wall.position.set(0, 2.75, -2.05);
    scene.add(wall);

    const cabinet = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 2.5, 0.14),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 })
    );
    cabinet.position.set(0, 1.73, -1.88);
    scene.add(cabinet);

    const boardCenterY = 1.73;
    const boardZ = -1.78;
    const doubleRingWorldRadius = 0.815;
    const boardTex = createDartboardTexture(maxAnisotropy);
    const boardDisk = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.05, 0.08, 48),
      [
        new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.75 }),
        new THREE.MeshStandardMaterial({ map: boardTex, roughness: 0.82 }),
        new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.75 }),
      ]
    );
    boardDisk.rotation.x = Math.PI / 2;
    boardDisk.position.set(0, boardCenterY, boardZ);
    scene.add(boardDisk);

    const reticleGroup = new THREE.Group();
    const reticleOuter = new THREE.Mesh(
      new THREE.RingGeometry(0.055, 0.075, 24),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
    );
    const reticleDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.018, 16),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    reticleGroup.add(reticleOuter, reticleDot);
    reticleGroup.position.set(0, boardCenterY, boardZ + 0.055);
    scene.add(reticleGroup);

    const thrower: AthleteRig = createAthleteCharacter({
      primaryColor: playerVisualRef.current.primary,
      secondaryColor: playerVisualRef.current.secondary,
      skinTone: playerVisualRef.current.skin,
      hairColor: playerVisualRef.current.hair,
      gear: 'dart',
      headwear: 'hair',
      scale: 1.02,
    });
    thrower.group.position.set(-0.92, 0, 3.15);
    thrower.group.rotation.y = Math.PI * 0.88;
    scene.add(thrower.group);

    const makeDartMesh = (flightColor: string) => {
      const d = new THREE.Group();
      const barrel = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.01, 0.16, 10),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.85, roughness: 0.22 })
      );
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = -0.08;
      const tip = new THREE.Mesh(
        new THREE.ConeGeometry(0.006, 0.06, 8),
        new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.15 })
      );
      tip.rotation.x = -Math.PI / 2;
      tip.position.z = -0.18;
      const flight = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.055, 0.06),
        new THREE.MeshStandardMaterial({ color: new THREE.Color(flightColor), roughness: 0.45 })
      );
      flight.position.z = 0.03;
      d.add(barrel, tip, flight);
      return d;
    };

    const flyingDart = makeDartMesh(playerVisualRef.current.primary);
    flyingDart.visible = false;
    scene.add(flyingDart);

    const stuckPool = Array.from({ length: 12 }, () => {
      const m = makeDartMesh(playerVisualRef.current.primary);
      m.visible = false;
      scene.add(m);
      return m;
    });

    let lastTeamKey = '';
    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const pv = playerVisualRef.current;
      const tk = `${pv.primary}|${pv.skin}`;
      if (tk !== lastTeamKey) {
        lastTeamKey = tk;
        thrower.setColors(pv.primary, pv.secondary, pv.skin, pv.hair);
      }

      const sim = simRef.current;
      const cfg = levelCfgRef.current;

      const swayX = Math.sin(elapsed * cfg.swaySpeed) * cfg.swayAmp;
      const swayY = Math.cos(elapsed * cfg.swaySpeed * 0.78) * (cfg.swayAmp * 0.72);
      sim.aimX = THREE.MathUtils.clamp(sim.manualOffsetX + swayX, -1.02, 1.02);
      sim.aimY = THREE.MathUtils.clamp(sim.manualOffsetY + swayY, -1.02, 1.02);

      reticleGroup.position.x = sim.aimX * doubleRingWorldRadius;
      reticleGroup.position.y = boardCenterY + sim.aimY * doubleRingWorldRadius;

      if (sim.throwAnim > 0) {
        sim.throwAnim = Math.max(0, sim.throwAnim - dt * 3.4);
        thrower.rightArm.rotation.x = -1.6 + (1 - sim.throwAnim) * 1.4;
      } else {
        thrower.rightArm.rotation.x = THREE.MathUtils.damp(
          thrower.rightArm.rotation.x,
          -1.15 + swayY * 0.25,
          8,
          dt
        );
        thrower.rightArm.rotation.z = THREE.MathUtils.damp(
          thrower.rightArm.rotation.z,
          -swayX * 0.2,
          8,
          dt
        );
      }

      const fly = dartFlyRef.current;
      if (fly.active) {
        fly.t = Math.min(1, fly.t + dt * 4.2);
        const targetX = fly.targetNormX * doubleRingWorldRadius;
        const targetY = boardCenterY + fly.targetNormY * doubleRingWorldRadius;
        const arcY = Math.sin(fly.t * Math.PI) * 0.24;

        flyingDart.visible = true;
        flyingDart.position.set(
          THREE.MathUtils.lerp(fly.startX, targetX, fly.t),
          THREE.MathUtils.lerp(fly.startY, targetY, fly.t) + arcY,
          THREE.MathUtils.lerp(fly.startZ, boardZ + 0.16, fly.t)
        );
        flyingDart.rotation.x = (0.5 - fly.t) * 0.35;

        if (fly.t >= 1) {
          fly.active = false;
          flyingDart.visible = false;
          stuckDartsRef.current.push({ x: targetX, y: targetY });
          if (stuckDartsRef.current.length > 12) {
            stuckDartsRef.current.shift();
          }

          const hit = evaluateDartThrow(fly.targetNormX, fly.targetNormY);
          sim.score += hit.score;
          sim.dartsThrown += 1;
          if (hit.multiplier === 3) sim.triples += 1;
          if (hit.isBull) sim.bulls += 1;
          if (matchModeRef.current !== 'practice') {
            sim.dartsLeft = Math.max(0, sim.dartsLeft - 1);
          }

          if (hit.score >= 50) sound.playWin();
          else if (hit.score > 0) sound.playHit();
          else sound.playMiss();

          setScore(sim.score);
          setDartsLeft(sim.dartsLeft);
          setLastHit(`${activePlayer.name}: ${hit.label}`);

          if (matchModeRef.current === 'multiplayer' && mpRoomRef.current) {
            mpRef.current.sendAction({
              type: 'dart:throw',
              normX: fly.targetNormX,
              normY: fly.targetNormY,
              label: hit.label,
              pts: hit.score,
            });
            mpRef.current.sendAction({
              type: 'player:progress',
              score: sim.score,
              secondaryStat: `${sim.dartsThrown}/${cfg.dartCount}`,
              finished: sim.dartsLeft <= 0,
            });
          }

          if (matchModeRef.current !== 'practice' && sim.dartsLeft <= 0) {
            window.setTimeout(() => {
              finishMatch(sim.score, sim.dartsThrown, sim.triples, sim.bulls);
            }, 500);
          }
        }
      }

      for (let i = 0; i < stuckPool.length; i++) {
        const pt = stuckDartsRef.current[i];
        if (pt) {
          stuckPool[i].visible = true;
          stuckPool[i].position.set(pt.x, pt.y, boardZ + 0.16);
        } else {
          stuckPool[i].visible = false;
        }
      }
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, [activePlayer.name, finishMatch]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shellState !== 'playing') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 1.85;
    const ny = (0.5 - (e.clientY - rect.top) / rect.height) * 1.85;
    simRef.current.manualOffsetX = THREE.MathUtils.clamp(nx, -0.95, 0.95);
    simRef.current.manualOffsetY = THREE.MathUtils.clamp(ny, -0.95, 0.95);
  };

  const handleStart = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      setTournament(createTournamentBracket('darts', userTeam));
    } else {
      setTournament(null);
    }
    resetArena(levelCfgRef.current);
    setShellState('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    if (matchMode === 'multiplayer' && mpRoom) {
      mp.rematch();
      return;
    }
    if (matchMode === 'tournament' && tournament?.eliminated) {
      setTournament(createTournamentBracket('darts', userTeam));
    }
    resetArena(levelCfgRef.current);
    setShellState('playing');
  };

  const handleNextLevel = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      resetArena(levelCfgRef.current);
      setShellState('playing');
      return;
    }
    const nextLvl = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(nextLvl);
    const nextCfg = getDartsLevelConfig(nextLvl);
    levelCfgRef.current = nextCfg;
    resetArena(nextCfg);
    setShellState('playing');
  };

  const mpRivalScore = mpRoom
    ? mpRole === 'host'
      ? mpRoom.guest?.score ?? 0
      : mpRoom.host.score
    : null;
  const mpRivalName = mpRoom
    ? mpRole === 'host'
      ? mpRoom.guest?.name ?? 'Rival'
      : mpRoom.host.name
    : rivalPlayer.name;

  const hud = (
    <div className="flex items-center gap-3 sm:gap-5 text-xs font-mono-tabular flex-wrap justify-center">
      <div>
        <span className="text-[#5F5E5B] mr-1">{userTeam.shortName}</span>
        <strong className="text-[#17171A] text-sm">{score}</strong>
      </div>
      {mpRivalScore !== null ? (
        <div>
          <span className="text-[#5F5E5B] mr-1">{mpRivalName}</span>
          <strong className="text-[#E54826]">{mpRivalScore}</strong>
        </div>
      ) : (
        matchMode !== 'practice' && (
          <div>
            <span className="text-[#5F5E5B] mr-1">Target</span>
            <strong className="text-[#15803D]">{levelCfg.targetScore}</strong>
          </div>
        )
      )}
      {matchMode !== 'practice' && (
        <div>
          <span className="text-[#5F5E5B] mr-1">Darts</span>
          <strong className="text-[#17171A]">{dartsLeft}</strong>
        </div>
      )}
    </div>
  );

  const titleSetup = (
    <SportsSetupPanel
      sport="darts"
      mode={matchMode}
      onChangeMode={setMatchMode}
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={ARCADE_MAX_LEVEL}
      accentColor={game.accentColor}
      levelSubtitle={`${levelCfg.tierName} · Score ${levelCfg.targetScore} in ${levelCfg.dartCount} darts`}
      onChangeLevel={setSelectedLevel}
      teams={DARTS_TEAMS}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSelectTeam}
      availablePlayers={userTeam.players}
      selectedPlayerId={activePlayer.id}
      onSelectPlayer={setSelectedPlayerId}
      rivalTeam={rivalTeam}
      multiplayerLobbyContent={
        <MultiplayerLobbyPanel
          sport="darts"
          accentColor={game.accentColor}
          mp={mp}
          settings={mpSettings}
          onChangeSettings={setMpSettings}
          selectedTeamId={selectedTeamId}
          selectedPlayerId={activePlayer.id}
          selectedPlayerName={activePlayer.name}
          initialRoomCode={initialRoomCode}
        />
      }
    />
  );

  return (
    <GameShell
      game={game}
      shellState={shellState}
      bestScore={bestScore}
      muted={muted}
      onToggleMute={onToggleMute}
      onStart={handleStart}
      onPauseToggle={() =>
        setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      }
      onRestart={handleRestart}
      onNextLevel={handleNextLevel}
      onBackToHub={onBackToHub}
      summary={summary}
      hudContent={hud}
      titleSetupContent={titleSetup}
      hideTitleStart={matchMode === 'multiplayer'}
    >
      <div className="w-full max-w-4xl flex flex-col items-center gap-3">
        <div
          onPointerMove={handlePointerMove}
          onPointerDown={(e) => {
            handlePointerMove(e);
            throwDart();
          }}
          className="relative w-full aspect-[16/9] min-h-[260px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-[#161922] shadow-sm cursor-crosshair touch-none"
        >
          <div ref={mountRef} className="w-full h-full" />

          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-2">
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                style={{ backgroundColor: userTeam.primaryColor, color: '#fff' }}
              >
                {userTeam.shortName}
              </span>
              <span>{activePlayer.name}</span>
              <span className="text-slate-400">vs</span>
              <span className="text-slate-300">{mpRivalName}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-[#FACC15] text-[11px] font-mono-tabular font-bold">
              {mpRoom
                ? `LIVE ${mpRoom.code} · ${mpRivalScore} pts`
                : matchMode === 'tournament' && tournament
                  ? tournament.matches[tournament.currentRound - 1]?.roundName
                  : matchMode === 'practice'
                    ? 'Practice Oche'
                    : `Lv ${levelCfg.level}`}
            </div>
          </div>

          {waitingRival && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#161922]/85 p-4">
              <div className="bg-white border border-[#E4E2DC] rounded-2xl p-5 text-center max-w-xs space-y-2">
                <div className="text-xs font-bold text-[#4C1D95]">Your Score: {score}</div>
                <p className="text-xs text-[#5F5E5B]">
                  Waiting for {mpRivalName} ({mpRivalScore ?? 0} pts) to finish their darts...
                </p>
              </div>
            </div>
          )}

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="px-3 py-1 rounded-lg bg-[#17171A]/90 text-white text-xs font-bold whitespace-nowrap">
              {lastHit}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={throwDart}
            style={{ backgroundColor: game.accentColor }}
            className="min-h-[48px] px-8 py-2.5 rounded-xl text-white font-display font-bold text-sm hover:opacity-90 active:scale-[0.98] cursor-pointer touch-manipulation"
          >
            Throw Dart (Click Board / Space)
          </button>
          {matchMode === 'practice' && (
            <button
              type="button"
              onClick={() => finishMatch(simRef.current.score, simRef.current.dartsThrown, simRef.current.triples, simRef.current.bulls)}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-white border border-[#E4E2DC] text-xs font-bold text-[#17171A] cursor-pointer"
            >
              Finish Drill
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
};
