import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { SportsSetupPanel } from '../components/SportsSetupPanel';
import { getGameById } from '../data/gameCatalog';
import { SHOOTING_TEAMS, getDefaultOpponentTeam, getTeamById } from '../data/sportsTeams';
import { advanceTournamentBracket, createTournamentBracket } from '../logic/auctionLogic';
import { ARCADE_MAX_LEVEL, getShootingLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import { DEFAULT_MULTIPLAYER_SETTINGS } from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
  createBullseyeTargetTexture,
  createDrawLoop,
  createStudioContext,
  createTurfTexture,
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

interface Target3D {
  id: number;
  kind: 'rail' | 'clay' | 'popup';
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  radius: number;
  points: number;
  ttl: number;
  mesh: THREE.Group;
  hitBox: THREE.Mesh;
}

const MAX_AMMO = 8;

export const TargetRangeGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('shooting');
  const [matchMode, setMatchMode] = useState<SportsMatchMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  const [selectedTeamId, setSelectedTeamId] = useState(SHOOTING_TEAMS[0].id);
  const userTeam = getTeamById('shooting', selectedTeamId);
  const [selectedPlayerId, setSelectedPlayerId] = useState(userTeam.players[0].id);
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    const nextTeam = getTeamById('shooting', teamId);
    setSelectedPlayerId(nextTeam.players[0].id);
  };

  const mpRoom = matchMode === 'multiplayer' && mp.room?.sport === 'shooting' ? mp.room : null;
  const mpRole = mp.role;

  const baseLevelCfg = getShootingLevelConfig(
    matchMode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 40
        : tournament.currentRound === 2
          ? 100
          : 165
      : matchMode === 'practice'
        ? 12
        : selectedLevel
  );

  const levelCfg = mpRoom
    ? {
        ...baseLevelCfg,
        roundSeconds: mpRoom.settings.shootingSeconds,
        speedScale:
          mpRoom.settings.shootingDifficulty === 'pro'
            ? 1.35
            : mpRoom.settings.shootingDifficulty === 'fast'
              ? 1.15
              : 0.95,
        radiusScale:
          mpRoom.settings.shootingDifficulty === 'pro' ? 0.85 : 1.0,
      }
    : baseLevelCfg;
  const levelCfgRef = useRef(levelCfg);
  levelCfgRef.current = levelCfg;

  const rivalTeam = mpRoom
    ? getTeamById(
        'shooting',
        mpRole === 'host'
          ? mpRoom.guest?.teamId ?? SHOOTING_TEAMS[1].id
          : mpRoom.host.teamId
      )
    : matchMode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('shooting', selectedTeamId, selectedLevel)
      : getDefaultOpponentTeam('shooting', selectedTeamId, selectedLevel);

  const activePlayer =
    userTeam.players.find((p) => p.id === selectedPlayerId) ?? userTeam.players[0];
  const rivalPlayer = rivalTeam.players[0];

  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [ammo, setAmmo] = useState(MAX_AMMO);
  const [timeLeft, setTimeLeft] = useState(levelCfg.roundSeconds);
  const [waitingRival, setWaitingRival] = useState(false);
  const [statusCall, setStatusCall] = useState('Click targets or clay discs to fire!');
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
  });
  playerVisualRef.current = {
    primary: userTeam.primaryColor,
    secondary: userTeam.secondaryColor,
    skin: activePlayer.skinTone,
    hair: activePlayer.hairColor,
  };

  const simRef = useRef({
    score: 0,
    combo: 0,
    ammo: MAX_AMMO,
    hits: 0,
    shots: 0,
    bullseyes: 0,
    reloading: false,
    reloadTimer: 0,
    spawnTimer: 0.25,
    nextId: 1,
    recoil: 0,
    timeLeft: levelCfg.roundSeconds,
    ended: false,
    aimNdcX: 0,
    aimNdcY: 0,
  });

  const sceneRefs = useRef<{
    scene: THREE.Scene | null;
    camera: THREE.PerspectiveCamera | null;
    targets: Target3D[];
    targetTex: THREE.CanvasTexture | null;
    raycaster: THREE.Raycaster;
  }>({
    scene: null,
    camera: null,
    targets: [],
    targetTex: null,
    raycaster: new THREE.Raycaster(),
  });

  const clearAllTargets = () => {
    const s = sceneRefs.current.scene;
    for (const t of sceneRefs.current.targets) {
      if (s) s.remove(t.mesh);
    }
    sceneRefs.current.targets = [];
  };

  const resetRound = useCallback((overrideCfg = levelCfgRef.current) => {
    clearAllTargets();
    simRef.current = {
      score: 0,
      combo: 0,
      ammo: MAX_AMMO,
      hits: 0,
      shots: 0,
      bullseyes: 0,
      reloading: false,
      reloadTimer: 0,
      spawnTimer: 0.15,
      nextId: 1,
      recoil: 0,
      timeLeft: overrideCfg.roundSeconds,
      ended: false,
      aimNdcX: 0,
      aimNdcY: 0,
    };
    setScore(0);
    setCombo(0);
    setAmmo(MAX_AMMO);
    setTimeLeft(overrideCfg.roundSeconds);
    setWaitingRival(false);
    setStatusCall('Click targets or clay discs to fire!');
    setSummary(null);
  }, []);

  const finishRound = useCallback(() => {
    const st = simRef.current;
    if (st.ended) return;
    st.ended = true;
    const cfg = levelCfgRef.current;
    const mode = matchModeRef.current;
    const acc = st.shots > 0 ? Math.round((st.hits / st.shots) * 100) : 0;

    if (mode === 'multiplayer' && mpRoomRef.current) {
      setWaitingRival(true);
      setStatusCall('Time up! Syncing final scoreboard...');
      mpRef.current.sendAction({
        type: 'player:progress',
        score: st.score,
        secondaryStat: `${acc}% Acc`,
        finished: true,
      });
      return;
    }

    const won = mode === 'practice' ? true : st.score >= cfg.goalScore;
    if (won) sound.playWin();
    else sound.playLose();

    if (mode === 'tournament' && tournamentRef.current) {
      const updated = advanceTournamentBracket(
        tournamentRef.current,
        won,
        st.score,
        cfg.goalScore
      );
      setTournament(updated);
      onFinishRun(st.score, won, cfg.level);
      const m = updated.matches[tournamentRef.current.currentRound - 1];
      setSummary({
        won,
        headline: updated.champion
          ? `${userTeam.shortName} Win the Marksman Trophy!`
          : won
            ? `${m.roundName} Won!`
            : `Eliminated in ${m.roundName}`,
        subline: `${activePlayer.name} scored ${st.score} vs ${rivalPlayer.name} (Target ${cfg.goalScore}).`,
        score: st.score,
        canAdvanceLevel: won && !updated.champion,
        nextLevelLabel: `Play Round ${updated.currentRound}`,
        stats: [
          { label: 'Score', value: st.score },
          { label: 'Accuracy', value: `${acc}%` },
          { label: 'Bullseyes', value: st.bullseyes },
        ],
      });
      setShellState('gameover');
      return;
    }

    onFinishRun(st.score, won, cfg.level);
    const canNext = mode === 'quick' && won && cfg.level < ARCADE_MAX_LEVEL;
    setSummary({
      won,
      headline:
        mode === 'practice'
          ? 'Range Drill Complete'
          : won
            ? `Level ${cfg.level} Cleared!`
            : 'Range Time Expired',
      subline:
        mode === 'practice'
          ? `${activePlayer.name} hit ${st.hits} targets with ${acc}% accuracy.`
          : won
            ? `${activePlayer.name} beat ${cfg.goalScore} pts (${acc}% accuracy).`
            : `Scored ${st.score} of ${cfg.goalScore} needed.`,
      score: st.score,
      canAdvanceLevel: canNext,
      nextLevelLabel: canNext ? `Level ${cfg.level + 1}` : undefined,
      stats: [
        { label: 'Score', value: st.score },
        { label: 'Accuracy', value: `${acc}%` },
        { label: 'Bullseyes', value: st.bullseyes },
      ],
    });
    setShellState('gameover');
  }, [activePlayer.name, onFinishRun, rivalPlayer.name, userTeam.shortName]);

  // Sync MP room start & completion
  const mpCompletedShownRef = useRef(false);
  useEffect(() => {
    if (matchMode !== 'multiplayer' || !mpRoom) return;
    if (mpRoom.status === 'playing' && shellState !== 'playing') {
      mpCompletedShownRef.current = false;
      resetRound({
        ...baseLevelCfg,
        roundSeconds: mpRoom.settings.shootingSeconds,
        speedScale:
          mpRoom.settings.shootingDifficulty === 'pro'
            ? 1.35
            : mpRoom.settings.shootingDifficulty === 'fast'
              ? 1.15
              : 0.95,
        radiusScale: mpRoom.settings.shootingDifficulty === 'pro' ? 0.85 : 1.0,
      });
      setShellState('playing');
    }

    if (mpRoom.status === 'finished' && !mpCompletedShownRef.current) {
      mpCompletedShownRef.current = true;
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
        headline: tie ? 'Dead Heat!' : won ? 'Shootout Victory!' : `${oppName} Won`,
        subline: `Final Score: You ${myScore} – ${oppScore} ${oppName}`,
        score: myScore,
        stats: [
          { label: 'Your Score', value: myScore },
          { label: 'Rival Score', value: oppScore },
          { label: 'Timer', value: `${mpRoom.settings.shootingSeconds}s` },
        ],
      });
      setShellState('gameover');
    }
  }, [baseLevelCfg, matchMode, mpRole, mpRoom, onFinishRun, resetRound, selectedLevel, shellState]);

  const triggerReload = useCallback(() => {
    const st = simRef.current;
    if (st.reloading || st.ammo === MAX_AMMO) return;
    st.reloading = true;
    st.reloadTimer = 0.75;
    setStatusCall('Reloading magazine...');
    sound.playTick();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellStateRef.current !== 'playing') return;
      if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        triggerReload();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerReload]);

  const spawnTarget3D = useCallback(() => {
    const sr = sceneRefs.current;
    if (!sr.scene || !sr.targetTex) return;
    const cfg = levelCfgRef.current;

    const roll = Math.random();
    const kind: Target3D['kind'] = roll < 0.45 ? 'rail' : roll < 0.8 ? 'clay' : 'popup';
    const radius = (kind === 'clay' ? 0.46 : 0.72) * cfg.radiusScale;
    const meshGroup = new THREE.Group();

    let hitMesh: THREE.Mesh;
    if (kind === 'clay') {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius * 0.88, 0.14, 20),
        new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
      );
      disc.rotation.x = Math.PI / 2 - 0.3;
      disc.castShadow = true;
      meshGroup.add(disc);
      hitMesh = disc;
    } else {
      const stand = new THREE.Mesh(
        new THREE.CylinderGeometry(0.04, 0.05, 1.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.6, roughness: 0.4 })
      );
      stand.position.y = -0.8;
      const plate = new THREE.Mesh(
        new THREE.CylinderGeometry(radius, radius, 0.08, 28),
        [
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
          new THREE.MeshStandardMaterial({ map: sr.targetTex, roughness: 0.6 }),
          new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.7 }),
        ]
      );
      plate.rotation.x = Math.PI / 2;
      plate.castShadow = true;
      meshGroup.add(stand, plate);
      hitMesh = plate;
    }

    const fromLeft = Math.random() < 0.5;
    const x = kind === 'popup' ? (Math.random() - 0.5) * 6.5 : fromLeft ? -4.8 : 4.8;
    const y = kind === 'clay' ? 1.5 + Math.random() * 1.1 : 1.65 + Math.random() * 1.2;
    const z = kind === 'clay' ? -8.2 - Math.random() * 3.0 : -6.5 - Math.random() * 5.0;
    const vx =
      kind === 'popup'
        ? 0
        : (fromLeft ? 1 : -1) * (3.2 + Math.random() * 2.5) * cfg.speedScale;
    const vy = kind === 'clay' ? 4.4 + Math.random() * 1.8 : 0;

    meshGroup.position.set(x, y, z);
    const id = simRef.current.nextId++;
    hitMesh.userData.targetId = id;
    sr.scene.add(meshGroup);

    sr.targets.push({
      id,
      kind,
      x,
      y,
      z,
      vx,
      vy,
      radius,
      points: kind === 'clay' ? 85 : kind === 'popup' ? 65 : 50,
      ttl: kind === 'popup' ? 2.4 : 4.8,
      mesh: meshGroup,
      hitBox: hitMesh,
    });
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0xbae6fd,
      fogNear: 26,
      fogFar: 88,
      fov: 46,
      testId: 'shooting-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;
    camera.position.set(0, 2.05, 5.4);
    camera.lookAt(0, 1.65, -7);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [10, 18, 12],
      keyColor: 0xfff5e0,
      keyIntensity: 2.4,
      skyColor: 0xbae6fd,
      groundColor: 0x365314,
      hemiIntensity: 1.15,
      shadowBounds: 16,
    });

    const turfTex = createTurfTexture(maxAnisotropy);
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ map: turfTex, roughness: 0.9 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);

    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(5.5, 0.9, 0.8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.6 })
    );
    bench.position.set(0, 0.45, 2.5);
    bench.receiveShadow = true;
    scene.add(bench);

    const bermMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.92 });
    const berm = new THREE.Mesh(new THREE.BoxGeometry(44, 3.2, 4), bermMat);
    berm.position.set(0, 1.5, -18.5);
    scene.add(berm);

    for (let i = -3; i <= 3; i++) {
      const hill = new THREE.Mesh(
        new THREE.ConeGeometry(8 + Math.abs(i) * 2, 7 + (i % 2) * 2.5, 10),
        new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.95 })
      );
      hill.position.set(i * 11, 3.2, -32 - Math.abs(i) * 2);
      scene.add(hill);
    }

    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.7, roughness: 0.3 });
    for (const rz of [-6.5, -11.5]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(16, 0.08, 0.08), railMat);
      rail.position.set(0, 0.25, rz);
      scene.add(rail);
    }

    const shooter: AthleteRig = createAthleteCharacter({
      primaryColor: playerVisualRef.current.primary,
      secondaryColor: playerVisualRef.current.secondary,
      skinTone: playerVisualRef.current.skin,
      hairColor: playerVisualRef.current.hair,
      gear: 'sport_rifle',
      headwear: 'cap',
      scale: 0.98,
    });
    shooter.group.position.set(-1.35, 0, 3.05);
    shooter.group.rotation.y = Math.PI * 0.92;
    shooter.rightArm.rotation.x = -1.25;
    scene.add(shooter.group);

    const targetTex = createBullseyeTargetTexture(maxAnisotropy);
    sceneRefs.current.scene = scene;
    sceneRefs.current.camera = camera;
    sceneRefs.current.targetTex = targetTex;
    spawnTarget3D();
    spawnTarget3D();

    let lastTeamKey = '';
    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt) => {
      const pv = playerVisualRef.current;
      const tk = `${pv.primary}|${pv.skin}`;
      if (tk !== lastTeamKey) {
        lastTeamKey = tk;
        shooter.setColors(pv.primary, pv.secondary, pv.skin, pv.hair);
      }

      const st = simRef.current;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;

      if (shellStateRef.current === 'playing' && !st.ended) {
        if (mode !== 'practice') {
          st.timeLeft = Math.max(0, st.timeLeft - dt);
          if (Math.ceil(st.timeLeft) !== timeLeft) {
            setTimeLeft(Math.ceil(st.timeLeft));
          }
          if (st.timeLeft <= 0) {
            finishRound();
            return;
          }
        }

        if (st.reloading) {
          st.reloadTimer -= dt;
          if (st.reloadTimer <= 0) {
            st.reloading = false;
            st.ammo = MAX_AMMO;
            setAmmo(MAX_AMMO);
            setStatusCall('Magazine Full!');
          }
        }

        st.spawnTimer -= dt;
        if (st.spawnTimer <= 0 && sceneRefs.current.targets.length < cfg.maxTargets) {
          spawnTarget3D();
          st.spawnTimer = cfg.spawnInterval;
        }

        for (let i = sceneRefs.current.targets.length - 1; i >= 0; i--) {
          const t = sceneRefs.current.targets[i];
          t.ttl -= dt;
          t.x += t.vx * dt;
          t.y += t.vy * dt;
          if (t.kind === 'clay') {
            t.vy -= 5.2 * dt;
          }
          t.mesh.position.set(t.x, t.y, t.z);

          if (t.ttl <= 0 || Math.abs(t.x) > 9.5 || t.y < -0.5) {
            scene.remove(t.mesh);
            sceneRefs.current.targets.splice(i, 1);
          }
        }
      }

      if (st.recoil > 0) st.recoil = Math.max(0, st.recoil - dt * 5);
      shooter.torso.rotation.y = THREE.MathUtils.damp(
        shooter.torso.rotation.y,
        -st.aimNdcX * 0.45,
        12,
        dt
      );
      shooter.rightArm.rotation.x = -1.25 - st.recoil * 0.25 + st.aimNdcY * 0.25;
    });
    loop.start();

    return () => {
      loop.stop();
      clearAllTargets();
      targetTex.dispose();
      sceneRefs.current.scene = null;
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, [finishRound, spawnTarget3D, timeLeft]);

  const handleFirePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (shellState !== 'playing') return;
    const st = simRef.current;
    if (st.ended || st.reloading) return;
    if (st.ammo <= 0) {
      triggerReload();
      return;
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const ndcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ndcY = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
    st.aimNdcX = ndcX;
    st.aimNdcY = ndcY;

    st.ammo -= 1;
    st.shots += 1;
    st.recoil = 1.0;
    setAmmo(st.ammo);

    const sr = sceneRefs.current;
    if (sr.camera && sr.targets.length > 0) {
      sr.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), sr.camera);
      const hitMeshes = sr.targets.map((t) => t.hitBox);
      const hits = sr.raycaster.intersectObjects(hitMeshes, false);

      if (hits.length > 0) {
        const hitObj = hits[0].object;
        const targetId = hitObj.userData.targetId as number;
        const idx = sr.targets.findIndex((t) => t.id === targetId);
        if (idx >= 0) {
          const target = sr.targets[idx];
          const hitPoint = hits[0].point;
          const distFromCenter = Math.hypot(hitPoint.x - target.x, hitPoint.y - target.y);
          const isBullseye = distFromCenter <= target.radius * 0.38;

          st.combo += 1;
          st.hits += 1;
          if (isBullseye) st.bullseyes += 1;
          const mult = Math.min(4, 1 + Math.floor((st.combo - 1) / 3));
          const pts = (isBullseye ? target.points * 2 : target.points) * mult;
          st.score += pts;

          setScore(st.score);
          setCombo(st.combo);
          setStatusCall(isBullseye ? `BULLSEYE +${pts}! (${st.combo}x)` : `TARGET HIT +${pts}!`);
          if (isBullseye) sound.playWin();
          else sound.playHit();

          sr.scene?.remove(target.mesh);
          sr.targets.splice(idx, 1);

          if (matchMode === 'multiplayer' && mpRoom) {
            mp.sendAction({
              type: 'player:progress',
              score: st.score,
              secondaryStat: `${st.combo}x`,
              finished: false,
            });
          }
        }
      } else {
        st.combo = 0;
        setCombo(0);
        setStatusCall('Shot missed!');
        sound.playMiss();
      }
    }

    if (st.ammo <= 0) {
      triggerReload();
    }
  };

  const handleStart = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      setTournament(createTournamentBracket('shooting', userTeam));
    } else {
      setTournament(null);
    }
    resetRound(levelCfgRef.current);
    setShellState('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    if (matchMode === 'multiplayer' && mpRoom) {
      mp.rematch();
      return;
    }
    if (matchMode === 'tournament' && tournament?.eliminated) {
      setTournament(createTournamentBracket('shooting', userTeam));
    }
    resetRound(levelCfgRef.current);
    setShellState('playing');
  };

  const handleNextLevel = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      resetRound(levelCfgRef.current);
      setShellState('playing');
      return;
    }
    const nextLvl = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(nextLvl);
    const nextCfg = getShootingLevelConfig(nextLvl);
    levelCfgRef.current = nextCfg;
    resetRound(nextCfg);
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
            <span className="text-[#5F5E5B] mr-1">Goal</span>
            <strong className="text-[#E54826]">{levelCfg.goalScore}</strong>
          </div>
        )
      )}
      {matchMode !== 'practice' && (
        <div>
          <span className="text-[#5F5E5B] mr-1">Time</span>
          <strong className="text-[#17171A]">{timeLeft}s</strong>
        </div>
      )}
      <div>
        <span className="text-[#5F5E5B] mr-1">Ammo</span>
        <strong className="text-[#17171A]">
          {ammo}/{MAX_AMMO}
        </strong>
      </div>
      <div>
        <span className="text-[#5F5E5B] mr-1">Combo</span>
        <strong className="text-[#15803D]">{combo}x</strong>
      </div>
    </div>
  );

  const titleSetup = (
    <SportsSetupPanel
      sport="shooting"
      mode={matchMode}
      onChangeMode={setMatchMode}
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={ARCADE_MAX_LEVEL}
      accentColor={game.accentColor}
      levelSubtitle={`${levelCfg.tierName} · Goal ${levelCfg.goalScore} pts in 45s`}
      onChangeLevel={setSelectedLevel}
      teams={SHOOTING_TEAMS}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSelectTeam}
      availablePlayers={userTeam.players}
      selectedPlayerId={activePlayer.id}
      onSelectPlayer={setSelectedPlayerId}
      rivalTeam={rivalTeam}
      multiplayerLobbyContent={
        <MultiplayerLobbyPanel
          sport="shooting"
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
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            simRef.current.aimNdcX = ((e.clientX - r.left) / r.width) * 2 - 1;
            simRef.current.aimNdcY = -(((e.clientY - r.top) / r.height) * 2 - 1);
          }}
          onPointerDown={handleFirePointer}
          className="relative w-full aspect-[16/9] min-h-[260px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-[#0F172A] shadow-sm cursor-crosshair touch-none"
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
                    ? 'Practice Range'
                    : `Lv ${levelCfg.level}`}
            </div>
          </div>

          {waitingRival && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0F172A]/85 p-4">
              <div className="bg-white border border-[#E4E2DC] rounded-2xl p-5 text-center max-w-xs space-y-2">
                <div className="text-xs font-bold text-[#4C1D95]">Your Score: {score}</div>
                <p className="text-xs text-[#5F5E5B]">
                  Waiting for {mpRivalName} ({mpRivalScore ?? 0} pts) to finish their clock...
                </p>
              </div>
            </div>
          )}

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="px-3 py-1 rounded-lg bg-[#17171A]/90 text-white text-xs font-bold whitespace-nowrap">
              {statusCall}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 w-full">
          <button
            type="button"
            onClick={triggerReload}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] text-xs font-bold text-[#17171A] cursor-pointer touch-manipulation"
          >
            Reload Magazine (R)
          </button>
          {matchMode === 'practice' && (
            <button
              type="button"
              onClick={finishRound}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#17171A] text-white text-xs font-bold cursor-pointer touch-manipulation"
            >
              Finish Practice
            </button>
          )}
        </div>
      </div>
    </GameShell>
  );
};
