import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { SportsSetupPanel } from '../components/SportsSetupPanel';
import { getGameById } from '../data/gameCatalog';
import { BADMINTON_TEAMS, getDefaultOpponentTeam, getTeamById } from '../data/sportsTeams';
import { stepShuttlePhysics } from '../logic/arcadePhysics';
import { advanceTournamentBracket, createTournamentBracket } from '../logic/auctionLogic';
import { ARCADE_MAX_LEVEL, getBadmintonLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import { DEFAULT_MULTIPLAYER_SETTINGS } from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
  createBadmintonCourtTexture,
  createDrawLoop,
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

export const ShuttleSmashGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('badminton');
  const [matchMode, setMatchMode] = useState<SportsMatchMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  const [selectedTeamId, setSelectedTeamId] = useState(BADMINTON_TEAMS[0].id);
  const userTeam = getTeamById('badminton', selectedTeamId);
  const [selectedPlayerId, setSelectedPlayerId] = useState(userTeam.players[0].id);
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    const nextTeam = getTeamById('badminton', teamId);
    setSelectedPlayerId(nextTeam.players[0].id);
  };

  const mpRoom = matchMode === 'multiplayer' && mp.room?.sport === 'badminton' ? mp.room : null;
  const mpRole = mp.role;
  const isMpMode = mpRoom !== null;

  const baseLevelCfg = getBadmintonLevelConfig(
    matchMode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 45
        : tournament.currentRound === 2
          ? 105
          : 170
      : matchMode === 'practice'
        ? 10
        : selectedLevel
  );

  const levelCfg = mpRoom
    ? {
        ...baseLevelCfg,
        winPoints: mpRoom.settings.badmintonWinPoints,
        shuttleSpeedScale:
          mpRoom.settings.badmintonSpeed === 'pro'
            ? 1.25
            : mpRoom.settings.badmintonSpeed === 'fast'
              ? 1.12
              : 1.0,
      }
    : baseLevelCfg;
  const levelCfgRef = useRef(levelCfg);
  levelCfgRef.current = levelCfg;

  const rivalTeam = mpRoom
    ? getTeamById(
        'badminton',
        mpRole === 'host'
          ? mpRoom.guest?.teamId ?? BADMINTON_TEAMS[1].id
          : mpRoom.host.teamId
      )
    : matchMode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('badminton', selectedTeamId, selectedLevel)
      : getDefaultOpponentTeam('badminton', selectedTeamId, selectedLevel);

  const activePlayer =
    userTeam.players.find((p) => p.id === selectedPlayerId) ?? userTeam.players[0];
  const rivalPlayer = rivalTeam.players[0];

  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [playerPts, setPlayerPts] = useState(0);
  const [aiPts, setAiPts] = useState(0);
  const [rallyCount, setRallyCount] = useState(0);
  const [statusMsg, setStatusMsg] = useState('Serve Ready');
  const [summary, setSummary] = useState<RunSummary | null>(null);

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
  const mpRoleRef = useRef(mpRole);
  mpRoleRef.current = mpRole;
  const keysRef = useRef<Set<string>>(new Set());

  const hostIsLocal = !isMpMode || mpRole === 'host';
  const leftTeam = hostIsLocal ? userTeam : rivalTeam;
  const rightTeam = hostIsLocal ? rivalTeam : userTeam;
  const leftPlayer = hostIsLocal ? activePlayer : rivalPlayer;
  const rightPlayer = hostIsLocal ? rivalPlayer : activePlayer;

  const visualRef = useRef({
    pPrimary: leftTeam.primaryColor,
    pSecondary: leftTeam.secondaryColor,
    pSkin: leftPlayer.skinTone,
    pHair: leftPlayer.hairColor,
    aPrimary: rightTeam.primaryColor,
    aSecondary: rightTeam.secondaryColor,
    aSkin: rightPlayer.skinTone,
    aHair: rightPlayer.hairColor,
    pPower: activePlayer.powerStat,
  });
  visualRef.current = {
    pPrimary: leftTeam.primaryColor,
    pSecondary: leftTeam.secondaryColor,
    pSkin: leftPlayer.skinTone,
    pHair: leftPlayer.hairColor,
    aPrimary: rightTeam.primaryColor,
    aSecondary: rightTeam.secondaryColor,
    aSkin: rightPlayer.skinTone,
    aHair: rightPlayer.hairColor,
    pPower: activePlayer.powerStat,
  };

  const simRef = useRef({
    px: 190,
    py: 410,
    pvy: 0,
    pSwing: 0,
    ax: 710,
    ay: 410,
    avy: 0,
    aSwing: 0,
    sx: 230,
    sy: 320,
    svx: 0,
    svy: 0,
    serving: true,
    serveTimer: 0.6,
    pPts: 0,
    aPts: 0,
    rally: 0,
    maxRally: 0,
    hitstop: 0,
    ended: false,
    touchTargetX: null as number | null,
    syncAccum: 0,
  });

  const resetMatch = useCallback(() => {
    simRef.current = {
      px: 190,
      py: 410,
      pvy: 0,
      pSwing: 0,
      ax: 710,
      ay: 410,
      avy: 0,
      aSwing: 0,
      sx: 230,
      sy: 320,
      svx: 0,
      svy: 0,
      serving: true,
      serveTimer: 0.45,
      pPts: 0,
      aPts: 0,
      rally: 0,
      maxRally: 0,
      hitstop: 0,
      ended: false,
      touchTargetX: null,
      syncAccum: 0,
    };
    setPlayerPts(0);
    setAiPts(0);
    setRallyCount(0);
    setStatusMsg('Serve Ready');
    setSummary(null);
  }, []);

  const finishMatch = useCallback(
    (won: boolean, pScore: number, aScore: number, maxRally: number) => {
      if (simRef.current.ended) return;
      simRef.current.ended = true;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;
      if (won) sound.playWin();
      else sound.playLose();

      const totalScore = pScore * 120 + maxRally * 25 + (won ? 200 : 0);

      if (mode === 'tournament' && tournamentRef.current) {
        const updated = advanceTournamentBracket(
          tournamentRef.current,
          won,
          pScore,
          aScore
        );
        setTournament(updated);
        onFinishRun(totalScore, won, cfg.level);
        const m = updated.matches[tournamentRef.current.currentRound - 1];
        setSummary({
          won,
          headline: updated.champion
            ? `${userTeam.shortName} Win the BWF Trophy!`
            : won
              ? `${m.roundName} Won!`
              : `Knocked Out in ${m.roundName}`,
          subline: `${activePlayer.name} vs ${rivalPlayer.name} (${pScore}–${aScore})`,
          score: totalScore,
          canAdvanceLevel: won && !updated.champion,
          nextLevelLabel: `Play Round ${updated.currentRound}`,
          stats: [
            { label: 'Score', value: `${pScore}-${aScore}` },
            { label: 'Best Rally', value: maxRally },
            { label: 'Player', value: activePlayer.name.split(' ')[0] },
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
            ? 'Practice Rally Complete'
            : mode === 'multiplayer'
              ? won
                ? 'Online Match Won!'
                : 'Opponent Won the Set'
              : won
                ? `Level ${cfg.level} Match Won!`
                : 'Rival Took the Set',
        subline: `${activePlayer.name} ${pScore} – ${aScore} ${rivalPlayer.name}`,
        score: totalScore,
        canAdvanceLevel: canNext,
        nextLevelLabel: canNext ? `Level ${cfg.level + 1}` : undefined,
        stats: [
          { label: 'Final Set', value: `${pScore}-${aScore}` },
          { label: 'Best Rally', value: maxRally },
          { label: 'Target', value: cfg.winPoints },
        ],
      });
      setShellState('gameover');
    },
    [activePlayer.name, onFinishRun, rivalPlayer.name, userTeam.shortName]
  );

  // Sync MP room start / score / completion
  useEffect(() => {
    if (matchMode !== 'multiplayer' || !mpRoom) return;
    if (mpRoom.status === 'playing' && shellState !== 'playing') {
      resetMatch();
      setShellState('playing');
    }

    const hostScore = mpRoom.host.score;
    const guestScore = mpRoom.guest?.score ?? 0;
    const localScore = mpRole === 'host' ? hostScore : guestScore;
    const remoteScore = mpRole === 'host' ? guestScore : hostScore;

    // Reset shuttle cleanly whenever score advances
    if (localScore !== simRef.current.pPts || remoteScore !== simRef.current.aPts) {
      simRef.current.pPts = localScore;
      simRef.current.aPts = remoteScore;
      simRef.current.serving = true;
      simRef.current.rally = 0;
      setPlayerPts(localScore);
      setAiPts(remoteScore);
      setRallyCount(0);
    }

    if (mpRoom.status === 'finished' && !simRef.current.ended) {
      const won = mpRoom.winnerRole === mpRole;
      finishMatch(won, localScore, remoteScore, simRef.current.maxRally);
    }
  }, [finishMatch, matchMode, mpRole, mpRoom, resetMatch, shellState]);

  // Listen to WebSocket opponent position & shuttle shots
  useEffect(() => {
    return mp.subscribeEvents((ev) => {
      if (ev.type !== 'badminton:sync') return;
      const s = simRef.current;
      if (ev.fromRole === 'host') {
        s.px = ev.px;
        s.py = ev.py;
        s.pSwing = ev.pSwing;
      } else {
        s.ax = ev.px;
        s.ay = ev.py;
        s.aSwing = ev.pSwing;
      }
      if (
        typeof ev.sx === 'number' &&
        typeof ev.sy === 'number' &&
        typeof ev.svx === 'number' &&
        typeof ev.svy === 'number'
      ) {
        s.serving = false;
        s.sx = ev.sx;
        s.sy = ev.sy;
        s.svx = ev.svx;
        s.svy = ev.svy;
        if (typeof ev.rally === 'number') {
          s.rally = ev.rally;
          s.maxRally = Math.max(s.maxRally, ev.rally);
          setRallyCount(ev.rally);
        }
        if (ev.statusMsg) setStatusMsg(ev.statusMsg);
        sound.playHit();
      }
    });
  }, [mp]);

  const playerStroke = useCallback(
    (kind: 'clear' | 'drop' | 'smash') => {
      if (shellStateRef.current !== 'playing') return;
      const s = simRef.current;
      if (s.ended) return;

      const isGuest = matchModeRef.current === 'multiplayer' && mpRoleRef.current === 'guest';
      const pow = visualRef.current.pPower;
      const cfg = levelCfgRef.current;
      const spd = cfg.shuttleSpeedScale * pow;

      if (isGuest) {
        s.aSwing = 0.28;
        const dist = Math.hypot(s.sx - s.ax, s.sy - (s.ay - 36));
        if (!s.serving && dist < 130 && s.sx > 435) {
          if (kind === 'smash') {
            s.svx = -760 * spd;
            s.svy = s.ay < 395 ? 190 : -240;
            s.hitstop = 0.04;
            setStatusMsg(`${activePlayer.name}: SMASH!`);
            sound.playWin();
          } else if (kind === 'drop') {
            s.svx = -340 * spd;
            s.svy = -460;
            setStatusMsg(`${activePlayer.name}: Drop Shot`);
            sound.playHit();
          } else {
            s.svx = -520 * spd;
            s.svy = -760;
            setStatusMsg(`${activePlayer.name}: High Clear`);
            sound.playHit();
          }
          s.rally += 1;
          s.maxRally = Math.max(s.maxRally, s.rally);
          setRallyCount(s.rally);
          mpRef.current.sendAction({
            type: 'badminton:sync',
            px: s.ax,
            py: s.ay,
            pSwing: s.aSwing,
            sx: s.sx,
            sy: s.sy,
            svx: s.svx,
            svy: s.svy,
            rally: s.rally,
            statusMsg: `${activePlayer.name}: ${kind.toUpperCase()}`,
          });
        } else {
          sound.playClick();
        }
        return;
      }

      // Host / Solo (Left Court)
      s.pSwing = 0.28;
      if (s.serving && s.sx < 450) {
        s.serving = false;
        s.svx = 460 * pow;
        s.svy = -620;
        s.rally = 1;
        setRallyCount(1);
        const msg = `${activePlayer.name}: Serve!`;
        setStatusMsg(msg);
        sound.playHit();
        if (matchModeRef.current === 'multiplayer') {
          mpRef.current.sendAction({
            type: 'badminton:sync',
            px: s.px,
            py: s.py,
            pSwing: s.pSwing,
            sx: s.sx,
            sy: s.sy,
            svx: s.svx,
            svy: s.svy,
            rally: 1,
            statusMsg: msg,
          });
        }
        return;
      }

      const dist = Math.hypot(s.sx - s.px, s.sy - (s.py - 36));
      if (dist < 126 && s.sx < 465) {
        if (kind === 'smash') {
          s.svx = 760 * spd;
          s.svy = s.py < 395 ? 190 : -240;
          s.hitstop = 0.04;
          setStatusMsg(`${activePlayer.name}: SMASH!`);
          sound.playWin();
        } else if (kind === 'drop') {
          s.svx = 340 * spd;
          s.svy = -460;
          setStatusMsg(`${activePlayer.name}: Drop Shot`);
          sound.playHit();
        } else {
          s.svx = 520 * spd;
          s.svy = -760;
          setStatusMsg(`${activePlayer.name}: High Clear`);
          sound.playHit();
        }
        s.rally += 1;
        s.maxRally = Math.max(s.maxRally, s.rally);
        setRallyCount(s.rally);
        if (matchModeRef.current === 'multiplayer') {
          mpRef.current.sendAction({
            type: 'badminton:sync',
            px: s.px,
            py: s.py,
            pSwing: s.pSwing,
            sx: s.sx,
            sy: s.sy,
            svx: s.svx,
            svy: s.svy,
            rally: s.rally,
            statusMsg: `${activePlayer.name}: ${kind.toUpperCase()}`,
          });
        }
      } else {
        sound.playClick();
      }
    },
    [activePlayer.name]
  );

  const triggerJump = useCallback(() => {
    const s = simRef.current;
    const isGuest = matchModeRef.current === 'multiplayer' && mpRoleRef.current === 'guest';
    if (isGuest) {
      if (s.ay >= 408) s.avy = -440;
    } else {
      if (s.py >= 408) s.pvy = -440;
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key.toLowerCase());
      if (shellStateRef.current !== 'playing') return;
      if (e.key === 'w' || e.key === 'W' || e.key === 'ArrowUp') {
        e.preventDefault();
        triggerJump();
      } else if (e.key === 'j' || e.key === 'J') {
        e.preventDefault();
        playerStroke('clear');
      } else if (e.key === 'k' || e.key === 'K') {
        e.preventDefault();
        playerStroke('drop');
      } else if (e.key === ' ') {
        e.preventDefault();
        playerStroke('smash');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [playerStroke, triggerJump]);

  // 3D Badminton Arena
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x0f172a,
      fogNear: 24,
      fogFar: 68,
      fov: 44,
      testId: 'badminton-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;
    camera.position.set(0, 5.2, 12.6);
    camera.lookAt(0, 1.35, 0);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [6, 16, 10],
      keyColor: 0xfff8e7,
      keyIntensity: 2.5,
      skyColor: 0x93c5fd,
      groundColor: 0x14532d,
      hemiIntensity: 1.15,
      shadowBounds: 14,
    });

    const arenaFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 32),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 })
    );
    arenaFloor.rotation.x = -Math.PI / 2;
    arenaFloor.receiveShadow = true;
    scene.add(arenaFloor);

    const courtTex = createBadmintonCourtTexture(maxAnisotropy);
    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(14.4, 7.2),
      new THREE.MeshStandardMaterial({ map: courtTex, roughness: 0.58 })
    );
    court.rotation.x = -Math.PI / 2;
    court.position.y = 0.025;
    court.receiveShadow = true;
    scene.add(court);

    const postMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.25 });
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 10), postMat);
    postL.position.set(0, 0.825, -3.2);
    const postR = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.65, 10), postMat);
    postR.position.set(0, 0.825, 3.2);
    const netBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.1, 6.4),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
    );
    netBand.position.set(0, 1.56, 0);
    const netMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.85, 6.35),
      new THREE.MeshStandardMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0.65,
        roughness: 0.8,
      })
    );
    netMesh.position.set(0, 1.1, 0);
    scene.add(postL, postR, netBand, netMesh);

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(44, 12, 0.4),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    backWall.position.set(0, 5.5, -7.5);
    scene.add(backWall);

    const playerRig: AthleteRig = createAthleteCharacter({
      primaryColor: visualRef.current.pPrimary,
      secondaryColor: visualRef.current.pSecondary,
      skinTone: visualRef.current.pSkin,
      hairColor: visualRef.current.pHair,
      gear: 'badminton_racquet',
      headwear: 'headband',
      scale: 1.0,
    });
    playerRig.group.rotation.y = Math.PI / 2;
    scene.add(playerRig.group);

    const rivalRig: AthleteRig = createAthleteCharacter({
      primaryColor: visualRef.current.aPrimary,
      secondaryColor: visualRef.current.aSecondary,
      skinTone: visualRef.current.aSkin,
      hairColor: visualRef.current.aHair,
      gear: 'badminton_racquet',
      headwear: 'headband',
      scale: 1.0,
    });
    rivalRig.group.rotation.y = -Math.PI / 2;
    scene.add(rivalRig.group);

    const shuttleGroup = new THREE.Group();
    const cork = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 })
    );
    const skirt = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.24, 14, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide })
    );
    skirt.position.y = 0.14;
    shuttleGroup.add(cork, skirt);
    scene.add(shuttleGroup);

    const shuttleShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.2, 14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45, depthWrite: false })
    );
    shuttleShadow.rotation.x = -Math.PI / 2;
    shuttleShadow.position.y = 0.04;
    scene.add(shuttleShadow);

    const mapX = (vx: number) => ((vx - 450) / 450) * 6.4;
    const mapY = (vy: number) => Math.max(0.1, (430 - vy) / 85);

    let lastVisKey = '';
    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt, elapsed) => {
      const vr = visualRef.current;
      const vk = `${vr.pPrimary}|${vr.pSkin}|${vr.aPrimary}|${vr.aSkin}`;
      if (vk !== lastVisKey) {
        lastVisKey = vk;
        playerRig.setColors(vr.pPrimary, vr.pSecondary, vr.pSkin, vr.pHair);
        rivalRig.setColors(vr.aPrimary, vr.aSecondary, vr.aSkin, vr.aHair);
      }

      const s = simRef.current;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;
      const isMp = mode === 'multiplayer' && mpRoomRef.current !== null;
      const isGuest = isMp && mpRoleRef.current === 'guest';

      if (shellStateRef.current === 'playing' && !s.ended) {
        if (s.hitstop > 0) {
          s.hitstop = Math.max(0, s.hitstop - dt);
        } else {
          if (s.pSwing > 0) s.pSwing = Math.max(0, s.pSwing - dt);
          if (s.aSwing > 0) s.aSwing = Math.max(0, s.aSwing - dt);

          const keys = keysRef.current;
          let move = 0;
          if (keys.has('a') || keys.has('arrowleft')) move -= 1;
          if (keys.has('d') || keys.has('arrowright')) move += 1;

          if (isGuest) {
            if (s.touchTargetX !== null && Math.abs(s.touchTargetX - s.ax) > 10) {
              move = s.touchTargetX > s.ax ? 1 : -1;
            }
            s.ax = THREE.MathUtils.clamp(s.ax + move * 320 * dt, 490, 830);
            s.avy += 1050 * dt;
            s.ay = Math.min(410, s.ay + s.avy * dt);
            if (s.ay >= 410) s.avy = 0;
          } else {
            if (s.touchTargetX !== null && Math.abs(s.touchTargetX - s.px) > 10) {
              move = s.touchTargetX > s.px ? 1 : -1;
            }
            s.px = THREE.MathUtils.clamp(s.px + move * 320 * dt, 70, 410);
            s.pvy += 1050 * dt;
            s.py = Math.min(410, s.py + s.pvy * dt);
            if (s.py >= 410) s.pvy = 0;
          }

          if (!isMp) {
            // AI Rival movement
            const aiTarget = s.sx > 430 ? THREE.MathUtils.clamp(s.sx, 490, 830) : 690;
            const aiDiff = aiTarget - s.ax;
            if (Math.abs(aiDiff) > 6) {
              s.ax += Math.sign(aiDiff) * Math.min(Math.abs(aiDiff), cfg.aiSpeed * dt);
            }
          } else {
            // Stream local player position at ~18 Hz
            s.syncAccum += dt;
            if (s.syncAccum >= 0.055) {
              s.syncAccum = 0;
              mpRef.current.sendAction({
                type: 'badminton:sync',
                px: isGuest ? s.ax : s.px,
                py: isGuest ? s.ay : s.py,
                pSwing: isGuest ? s.aSwing : s.pSwing,
              });
            }
          }

          if (s.serving) {
            s.sx = s.px + 38;
            s.sy = s.py - 68;
          } else {
            const nextS = stepShuttlePhysics(
              { x: s.sx, y: s.sy, vx: s.svx, vy: s.svy },
              dt
            );
            s.sx = nextS.x;
            s.sy = nextS.y;
            s.svx = nextS.vx;
            s.svy = nextS.vy;

            if (Math.abs(s.sx - 450) < 12 && s.sy > 305) {
              s.svx *= -0.3;
              s.sx = s.sx < 450 ? 436 : 464;
              sound.playMiss();
            }

            if (!isMp) {
              // AI Return in Solo modes
              if (s.sx > 460 && s.svx > 0 && Math.hypot(s.sx - s.ax, s.sy - (s.ay - 36)) < 75) {
                s.aSwing = 0.28;
                const isSmash = Math.random() < cfg.smashChance && s.sy < 330;
                s.svx = -(isSmash ? 680 : 480) * cfg.shuttleSpeedScale;
                s.svy = isSmash ? 140 : -670;
                s.rally += 1;
                s.maxRally = Math.max(s.maxRally, s.rally);
                setRallyCount(s.rally);
                setStatusMsg(
                  isSmash ? `${rivalPlayer.name}: Smash!` : `${rivalPlayer.name}: Return`
                );
                sound.playHit();
              }

              if (s.sy >= 428) {
                const playerScored = s.sx >= 450;
                if (playerScored) {
                  s.pPts += 1;
                  setPlayerPts(s.pPts);
                  setStatusMsg(`${activePlayer.name} Point!`);
                  sound.playWin();
                } else if (mode !== 'practice') {
                  s.aPts += 1;
                  setAiPts(s.aPts);
                  setStatusMsg(`${rivalPlayer.name} Point`);
                  sound.playLose();
                } else {
                  setStatusMsg('Practice Rally Reset');
                }

                if (mode !== 'practice' && (s.pPts >= cfg.winPoints || s.aPts >= cfg.winPoints)) {
                  finishMatch(s.pPts >= cfg.winPoints, s.pPts, s.aPts, s.maxRally);
                } else {
                  s.serving = true;
                  s.rally = 0;
                  setRallyCount(0);
                }
              }
            } else if (!isGuest && s.sy >= 428) {
              // In Multiplayer, Host authoritatively reports floor-landing points to server
              const hostScored = s.sx >= 450;
              s.serving = true;
              mpRef.current.sendAction({
                type: 'badminton:point',
                scorerRole: hostScored ? 'host' : 'guest',
                rally: s.maxRally,
              });
            }
          }
        }
      }

      playerRig.group.position.set(mapX(s.px), Math.max(0, (410 - s.py) / 85), 0);
      rivalRig.group.position.set(mapX(s.ax), Math.max(0, (410 - s.ay) / 85), 0);

      playerRig.rightArm.rotation.x =
        s.pSwing > 0
          ? -1.8 + (0.28 - s.pSwing) * 8
          : -0.65 + Math.sin(elapsed * 3) * 0.08;
      rivalRig.rightArm.rotation.x =
        s.aSwing > 0
          ? -1.8 + (0.28 - s.aSwing) * 8
          : -0.65 + Math.cos(elapsed * 3) * 0.08;

      const sx3 = mapX(s.sx);
      const sy3 = mapY(s.sy);
      shuttleGroup.position.set(sx3, sy3, 0);
      shuttleGroup.rotation.z = s.svx >= 0 ? -Math.PI / 3 : Math.PI / 3;
      shuttleShadow.position.set(sx3, 0.04, 0);
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, [activePlayer.name, finishMatch, rivalPlayer.name]);

  const handleStart = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      setTournament(createTournamentBracket('badminton', userTeam));
    } else {
      setTournament(null);
    }
    resetMatch();
    setShellState('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    if (matchMode === 'multiplayer' && mpRoom) {
      mp.rematch();
      return;
    }
    if (matchMode === 'tournament' && tournament?.eliminated) {
      setTournament(createTournamentBracket('badminton', userTeam));
    }
    resetMatch();
    setShellState('playing');
  };

  const handleNextLevel = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      resetMatch();
      setShellState('playing');
      return;
    }
    const nextLvl = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(nextLvl);
    levelCfgRef.current = getBadmintonLevelConfig(nextLvl);
    resetMatch();
    setShellState('playing');
  };

  const hud = (
    <div className="flex items-center gap-3 sm:gap-5 text-xs font-mono-tabular flex-wrap justify-center">
      <div>
        <span className="text-[#5F5E5B] mr-1">{userTeam.shortName}</span>
        <strong className="text-[#15803D] text-sm">{playerPts}</strong>
      </div>
      <div>
        <span className="text-[#5F5E5B] mr-1">{rivalTeam.shortName}</span>
        <strong className="text-[#E54826] text-sm">{aiPts}</strong>
      </div>
      {matchMode !== 'practice' && (
        <div>
          <span className="text-[#5F5E5B] mr-1">First to</span>
          <strong className="text-[#17171A]">{levelCfg.winPoints}</strong>
        </div>
      )}
      <div>
        <span className="text-[#5F5E5B] mr-1">Rally</span>
        <strong className="text-[#17171A]">{rallyCount}</strong>
      </div>
    </div>
  );

  const titleSetup = (
    <SportsSetupPanel
      sport="badminton"
      mode={matchMode}
      onChangeMode={setMatchMode}
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={ARCADE_MAX_LEVEL}
      accentColor={game.accentColor}
      levelSubtitle={`${levelCfg.tierName} · First to ${levelCfg.winPoints} points`}
      onChangeLevel={setSelectedLevel}
      teams={BADMINTON_TEAMS}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSelectTeam}
      availablePlayers={userTeam.players}
      selectedPlayerId={activePlayer.id}
      onSelectPlayer={setSelectedPlayerId}
      rivalTeam={rivalTeam}
      multiplayerLobbyContent={
        <MultiplayerLobbyPanel
          sport="badminton"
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
          onPointerDown={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            const frac = (e.clientX - r.left) / r.width;
            const isGuest = matchMode === 'multiplayer' && mpRole === 'guest';
            simRef.current.touchTargetX = isGuest
              ? THREE.MathUtils.clamp(450 + (frac - 0.5) * 900, 490, 830)
              : THREE.MathUtils.clamp(frac * 450, 70, 410);
          }}
          onPointerUp={() => {
            simRef.current.touchTargetX = null;
          }}
          className="relative w-full aspect-[16/9] min-h-[260px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-[#0F172A] shadow-sm touch-none"
        >
          <div ref={mountRef} className="w-full h-full" />

          <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-white text-[11px] sm:text-xs font-semibold flex items-center gap-2">
              <span
                className="px-1.5 py-0.5 rounded text-[10px] font-extrabold"
                style={{ backgroundColor: leftTeam.primaryColor, color: '#fff' }}
              >
                {leftTeam.shortName}
              </span>
              <span>{leftPlayer.name}</span>
              <span className="text-slate-400">vs</span>
              <span className="text-slate-300">{rightPlayer.name}</span>
            </div>
            <div className="px-2.5 py-1 rounded-lg bg-[#17171A]/90 text-[#FACC15] text-[11px] font-mono-tabular font-bold">
              {mpRoom
                ? `LIVE ${mpRoom.code} · To ${levelCfg.winPoints}`
                : matchMode === 'tournament' && tournament
                  ? tournament.matches[tournament.currentRound - 1]?.roundName
                  : matchMode === 'practice'
                    ? 'Practice Court'
                    : `Lv ${levelCfg.level}`}
            </div>
          </div>

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="px-3 py-1 rounded-lg bg-[#17171A]/90 text-white text-xs font-bold whitespace-nowrap">
              {statusMsg}
            </div>
          </div>
        </div>

        <div className="w-full grid grid-cols-4 gap-2">
          <button
            type="button"
            onClick={triggerJump}
            className="min-h-[48px] py-2 px-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
          >
            Jump (W)
          </button>
          <button
            type="button"
            onClick={() => playerStroke('clear')}
            className="min-h-[48px] py-2 px-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
          >
            Clear (J)
          </button>
          <button
            type="button"
            onClick={() => playerStroke('drop')}
            className="min-h-[48px] py-2 px-2 rounded-xl bg-white border border-[#E4E2DC] hover:bg-[#ECEAE3] font-display font-bold text-xs sm:text-sm text-[#17171A] cursor-pointer touch-manipulation"
          >
            Drop (K)
          </button>
          <button
            type="button"
            onClick={() => playerStroke('smash')}
            style={{ backgroundColor: game.accentColor }}
            className="min-h-[48px] py-2 px-2 rounded-xl text-white font-display font-bold text-xs sm:text-sm hover:opacity-90 cursor-pointer touch-manipulation"
          >
            Smash (Space)
          </button>
        </div>
      </div>
    </GameShell>
  );
};
