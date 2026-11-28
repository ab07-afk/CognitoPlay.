import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GameShell } from '../components/GameShell';
import { MultiplayerLobbyPanel } from '../components/MultiplayerLobbyPanel';
import { SportsSetupPanel } from '../components/SportsSetupPanel';
import { getGameById } from '../data/gameCatalog';
import { HOOPS_TEAMS, getDefaultOpponentTeam, getTeamById } from '../data/sportsTeams';
import { stepBasketballPhysics } from '../logic/arcadePhysics';
import { advanceTournamentBracket, createTournamentBracket } from '../logic/auctionLogic';
import { ARCADE_MAX_LEVEL, getHoopsLevelConfig } from '../logic/levels';
import { useMultiplayerRoom } from '../logic/multiplayerClient';
import { DEFAULT_MULTIPLAYER_SETTINGS } from '../logic/multiplayerLogic';
import { sound } from '../logic/sound';
import { createAthleteCharacter, type AthleteRig } from '../three/characterBuilder';
import {
  addStudioLighting,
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

export const HoopsArcGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  initialRoomCode = '',
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('hoops');
  const [matchMode, setMatchMode] = useState<SportsMatchMode>(() =>
    initialRoomCode ? 'multiplayer' : 'quick'
  );
  const [selectedLevel, setSelectedLevel] = useState(() =>
    Math.min(ARCADE_MAX_LEVEL, Math.max(1, highestLevel))
  );
  const [mpSettings, setMpSettings] = useState<MultiplayerSettings>(DEFAULT_MULTIPLAYER_SETTINGS);
  const mp = useMultiplayerRoom();

  const [selectedTeamId, setSelectedTeamId] = useState(HOOPS_TEAMS[0].id);
  const userTeam = getTeamById('hoops', selectedTeamId);
  const [selectedPlayerId, setSelectedPlayerId] = useState(userTeam.players[0].id);
  const [tournament, setTournament] = useState<TournamentBracket | null>(null);

  const handleSelectTeam = (teamId: string) => {
    setSelectedTeamId(teamId);
    const nextTeam = getTeamById('hoops', teamId);
    setSelectedPlayerId(nextTeam.players[0].id);
  };

  const mpRoom = matchMode === 'multiplayer' && mp.room?.sport === 'hoops' ? mp.room : null;
  const mpRole = mp.role;

  const baseLevelCfg = getHoopsLevelConfig(
    matchMode === 'tournament' && tournament
      ? tournament.currentRound === 1
        ? 40
        : tournament.currentRound === 2
          ? 100
          : 165
      : matchMode === 'practice'
        ? 8
        : selectedLevel
  );

  const levelCfg = mpRoom
    ? {
        ...baseLevelCfg,
        clockSeconds: mpRoom.settings.hoopsSeconds,
        hoopMoveSpeed: mpRoom.settings.hoopsMovingRim ? 65 : 0,
      }
    : baseLevelCfg;
  const levelCfgRef = useRef(levelCfg);
  levelCfgRef.current = levelCfg;

  const rivalTeam = mpRoom
    ? getTeamById(
        'hoops',
        mpRole === 'host'
          ? mpRoom.guest?.teamId ?? HOOPS_TEAMS[1].id
          : mpRoom.host.teamId
      )
    : matchMode === 'tournament' && tournament
      ? tournament.matches[tournament.currentRound - 1]?.opponentTeam ??
        getDefaultOpponentTeam('hoops', selectedTeamId, selectedLevel)
      : getDefaultOpponentTeam('hoops', selectedTeamId, selectedLevel);

  const activePlayer =
    userTeam.players.find((p) => p.id === selectedPlayerId) ?? userTeam.players[0];
  const rivalPlayer = rivalTeam.players[0];

  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [timeLeft, setTimeLeft] = useState(levelCfg.clockSeconds);
  const [waitingRival, setWaitingRival] = useState(false);
  const [angleDeg, setAngleDeg] = useState(52);
  const [powerPct, setPowerPct] = useState(68);
  const [callText, setCallText] = useState('Set arc & release Space / Shoot!');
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

  const visualRef = useRef({
    primary: userTeam.primaryColor,
    secondary: userTeam.secondaryColor,
    skin: activePlayer.skinTone,
    hair: activePlayer.hairColor,
  });
  visualRef.current = {
    primary: userTeam.primaryColor,
    secondary: userTeam.secondaryColor,
    skin: activePlayer.skinTone,
    hair: activePlayer.hairColor,
  };

  const simRef = useRef({
    bx: 165,
    by: 375,
    bvx: 0,
    bvy: 0,
    inAir: false,
    scoredThisShot: false,
    touchedRim: false,
    rimX: 720,
    rimY: 205,
    rimDir: 1,
    score: 0,
    streak: 0,
    makes: 0,
    attempts: 0,
    timeLeft: levelCfg.clockSeconds,
    ended: false,
    angle: 52,
    power: 68,
    shootAnim: 0,
  });

  useEffect(() => {
    simRef.current.angle = angleDeg;
  }, [angleDeg]);

  useEffect(() => {
    simRef.current.power = powerPct;
  }, [powerPct]);

  const resetCourt = useCallback((overrideCfg = levelCfgRef.current) => {
    simRef.current = {
      bx: 165,
      by: 375,
      bvx: 0,
      bvy: 0,
      inAir: false,
      scoredThisShot: false,
      touchedRim: false,
      rimX: 720,
      rimY: 205,
      rimDir: 1,
      score: 0,
      streak: 0,
      makes: 0,
      attempts: 0,
      timeLeft: overrideCfg.clockSeconds,
      ended: false,
      angle: simRef.current.angle,
      power: simRef.current.power,
      shootAnim: 0,
    };
    setScore(0);
    setStreak(0);
    setTimeLeft(overrideCfg.clockSeconds);
    setWaitingRival(false);
    setCallText('Set arc & press Space / Shoot!');
    setSummary(null);
  }, []);

  const finishGame = useCallback(() => {
    const s = simRef.current;
    if (s.ended) return;
    s.ended = true;
    const cfg = levelCfgRef.current;
    const mode = matchModeRef.current;
    const pct = s.attempts > 0 ? Math.round((s.makes / s.attempts) * 100) : 0;

    if (mode === 'multiplayer' && mpRoomRef.current) {
      setWaitingRival(true);
      setCallText('Shot clock expired! Waiting for rival...');
      mpRef.current.sendAction({
        type: 'player:progress',
        score: s.score,
        secondaryStat: `${s.makes} makes`,
        finished: true,
      });
      return;
    }

    const won = mode === 'practice' ? true : s.score >= cfg.goalPoints;
    if (won) sound.playWin();
    else sound.playLose();

    const totalScore = s.score * 50 + s.makes * 20;

    if (mode === 'tournament' && tournamentRef.current) {
      const updated = advanceTournamentBracket(
        tournamentRef.current,
        won,
        s.score,
        cfg.goalPoints
      );
      setTournament(updated);
      onFinishRun(totalScore, won, cfg.level);
      const m = updated.matches[tournamentRef.current.currentRound - 1];
      setSummary({
        won,
        headline: updated.champion
          ? `${userTeam.shortName} Win the Hardwood Cup!`
          : won
            ? `${m.roundName} Won!`
            : `Eliminated in ${m.roundName}`,
        subline: `${activePlayer.name} scored ${s.score} pts vs ${rivalPlayer.name} (Target ${cfg.goalPoints}).`,
        score: totalScore,
        canAdvanceLevel: won && !updated.champion,
        nextLevelLabel: `Play Round ${updated.currentRound}`,
        stats: [
          { label: 'Points', value: s.score },
          { label: 'Makes', value: `${s.makes}/${s.attempts}` },
          { label: 'FG%', value: `${pct}%` },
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
          ? 'Shootaround Complete'
          : won
            ? `Level ${cfg.level} Swish!`
            : 'Shot Clock Expired',
      subline: `${activePlayer.name} drained ${s.makes} buckets (${s.score} pts · ${pct}% FG).`,
      score: totalScore,
      canAdvanceLevel: canNext,
      nextLevelLabel: canNext ? `Level ${cfg.level + 1}` : undefined,
      stats: [
        { label: 'Points', value: s.score },
        { label: 'Makes', value: `${s.makes}/${s.attempts}` },
        { label: 'FG%', value: `${pct}%` },
      ],
    });
    setShellState('gameover');
  }, [activePlayer.name, onFinishRun, rivalPlayer.name, userTeam.shortName]);

  const mpDoneRef = useRef(false);
  useEffect(() => {
    if (matchMode !== 'multiplayer' || !mpRoom) return;
    if (mpRoom.status === 'playing' && shellState !== 'playing') {
      mpDoneRef.current = false;
      resetCourt({
        ...baseLevelCfg,
        clockSeconds: mpRoom.settings.hoopsSeconds,
        hoopMoveSpeed: mpRoom.settings.hoopsMovingRim ? 65 : 0,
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
      onFinishRun(myScore * 50, won, selectedLevel);
      setSummary({
        won,
        headline: tie ? 'Overtime Tie!' : won ? 'Hardwood Victory!' : `${oppName} Outscored You!`,
        subline: `Final Score: You ${myScore} – ${oppScore} ${oppName}`,
        score: myScore,
        stats: [
          { label: 'Your Points', value: myScore },
          { label: 'Rival Points', value: oppScore },
          { label: 'Clock', value: `${mpRoom.settings.hoopsSeconds}s` },
        ],
      });
      setShellState('gameover');
    }
  }, [baseLevelCfg, matchMode, mpRole, mpRoom, onFinishRun, resetCourt, selectedLevel, shellState]);

  const shootBall = useCallback(() => {
    if (shellStateRef.current !== 'playing') return;
    const s = simRef.current;
    if (s.inAir || s.ended) return;

    const rad = (s.angle * Math.PI) / 180;
    const speed = 590 + s.power * 5.2;
    s.bx = 165;
    s.by = 375;
    s.bvx = Math.cos(rad) * speed;
    s.bvy = -Math.sin(rad) * speed;
    s.inAir = true;
    s.scoredThisShot = false;
    s.touchedRim = false;
    s.attempts += 1;
    s.shootAnim = 1.0;
    sound.playTick();
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (shellStateRef.current !== 'playing') return;
      if (e.key === ' ') {
        e.preventDefault();
        shootBall();
      } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        setAngleDeg((a) => Math.min(75, a + 2));
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        setAngleDeg((a) => Math.max(30, a - 2));
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        setPowerPct((p) => Math.min(100, p + 3));
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        setPowerPct((p) => Math.max(35, p - 3));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shootBall]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const studio = createStudioContext(container, {
      skyColor: 0x0f172a,
      fogNear: 24,
      fogFar: 65,
      fov: 44,
      testId: 'hoops-canvas',
    });
    const { scene, camera, renderer, isSoftwareGl, maxAnisotropy } = studio;
    camera.position.set(0, 3.6, 11.4);
    camera.lookAt(0, 1.85, 0);

    addStudioLighting(scene, isSoftwareGl, {
      keyPos: [6, 15, 10],
      keyColor: 0xfff5e0,
      keyIntensity: 2.5,
      skyColor: 0x93c5fd,
      groundColor: 0x78350f,
      hemiIntensity: 1.05,
      shadowBounds: 12,
    });

    const woodTex = createHardwoodTexture(maxAnisotropy);
    const court = new THREE.Mesh(
      new THREE.PlaneGeometry(42, 24),
      new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.42 })
    );
    court.rotation.x = -Math.PI / 2;
    court.receiveShadow = true;
    scene.add(court);

    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(42, 12, 0.35),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })
    );
    wall.position.set(0, 5.5, -5.5);
    scene.add(wall);

    const hoopGroup = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.14, 3.4, 12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    pole.position.set(0.65, 1.7, 0);
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.12, 0.12),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 })
    );
    arm.position.set(0.28, 3.3, 0);
    const backboard = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 1.15, 1.65),
      new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.78,
        roughness: 0.2,
      })
    );
    backboard.position.set(-0.08, 3.45, 0);
    const shooterSquare = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.42, 0.55),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.4 })
    );
    shooterSquare.position.set(-0.09, 3.3, 0);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.032, 10, 28),
      new THREE.MeshStandardMaterial({ color: 0xea580c, metalness: 0.65, roughness: 0.25 })
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(-0.55, 3.05, 0);
    const net = new THREE.Mesh(
      new THREE.CylinderGeometry(0.36, 0.22, 0.52, 16, 1, true),
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        wireframe: true,
      })
    );
    net.position.set(-0.55, 2.78, 0);
    hoopGroup.add(pole, arm, backboard, shooterSquare, rim, net);
    scene.add(hoopGroup);

    const shooterRig: AthleteRig = createAthleteCharacter({
      primaryColor: visualRef.current.primary,
      secondaryColor: visualRef.current.secondary,
      skinTone: visualRef.current.skin,
      hairColor: visualRef.current.hair,
      gear: 'basketball',
      headwear: 'headband',
      scale: 1.05,
    });
    shooterRig.group.position.set(-4.35, 0, 0);
    shooterRig.group.rotation.y = Math.PI / 2;
    scene.add(shooterRig.group);

    const ballMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 18, 18),
      new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.55, metalness: 0.05 })
    );
    ballMesh.castShadow = true;
    scene.add(ballMesh);

    const ballShadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.26, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.45, depthWrite: false })
    );
    ballShadow.rotation.x = -Math.PI / 2;
    ballShadow.position.y = 0.03;
    scene.add(ballShadow);

    const arcDots = Array.from({ length: 8 }, () => {
      const dot = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 })
      );
      scene.add(dot);
      return dot;
    });

    const mapX = (vx: number) => ((vx - 450) / 450) * 5.8;
    const mapY = (vy: number) => Math.max(0.24, (450 - vy) / 80);

    let lastVisKey = '';
    const handleResize = () => studio.resize();
    window.addEventListener('resize', handleResize);

    const loop = createDrawLoop(renderer, scene, camera, isSoftwareGl, (dt) => {
      const vr = visualRef.current;
      const vk = `${vr.primary}|${vr.skin}`;
      if (vk !== lastVisKey) {
        lastVisKey = vk;
        shooterRig.setColors(vr.primary, vr.secondary, vr.skin, vr.hair);
      }

      const s = simRef.current;
      const cfg = levelCfgRef.current;
      const mode = matchModeRef.current;

      if (shellStateRef.current === 'playing' && !s.ended) {
        if (mode !== 'practice') {
          s.timeLeft = Math.max(0, s.timeLeft - dt);
          if (Math.ceil(s.timeLeft) !== timeLeft) {
            setTimeLeft(Math.ceil(s.timeLeft));
          }
          if (s.timeLeft <= 0) {
            finishGame();
            return;
          }
        }

        if (cfg.hoopMoveSpeed > 0) {
          s.rimY += s.rimDir * cfg.hoopMoveSpeed * dt;
          if (s.rimY < 135) {
            s.rimY = 135;
            s.rimDir = 1;
          } else if (s.rimY > 275) {
            s.rimY = 275;
            s.rimDir = -1;
          }
        }

        if (s.inAir) {
          const prevY = s.by;
          const next = stepBasketballPhysics(
            { x: s.bx, y: s.by, vx: s.bvx, vy: s.bvy },
            dt
          );
          s.bx = next.x;
          s.by = next.y;
          s.bvx = next.vx;
          s.bvy = next.vy;

          if (s.bx >= s.rimX + 35 && s.bx <= s.rimX + 55 && Math.abs(s.by - s.rimY) < 62) {
            s.bvx = -Math.abs(s.bvx) * 0.65;
            s.bx = s.rimX + 34;
            s.touchedRim = true;
            sound.playTick();
          }

          const rimRadius = 36 * cfg.rimWidthScale;
          if (
            !s.scoredThisShot &&
            prevY <= s.rimY &&
            s.by >= s.rimY &&
            s.bvy > 0 &&
            Math.abs(s.bx - s.rimX) <= rimRadius
          ) {
            s.scoredThisShot = true;
            s.makes += 1;
            s.streak += 1;
            const pts = (s.touchedRim ? 2 : 3) + (s.streak >= 3 ? 1 : 0);
            s.score += pts;
            setScore(s.score);
            setStreak(s.streak);
            setCallText(s.touchedRim ? `Banked In! +${pts}` : `CLEAN SWISH! +${pts}`);
            sound.playWin();

            if (mode === 'multiplayer' && mpRoomRef.current) {
              mpRef.current.sendAction({
                type: 'player:progress',
                score: s.score,
                secondaryStat: `${s.makes} makes`,
                finished: false,
              });
            }
          }

          if (s.by > 475 || s.bx > 920 || s.bx < -40) {
            if (!s.scoredThisShot) {
              s.streak = 0;
              setStreak(0);
              setCallText('Rim out — adjust arc!');
              sound.playMiss();
            }
            s.inAir = false;
            s.bx = 165;
            s.by = 375;
          }
        }
      }

      if (s.shootAnim > 0) {
        s.shootAnim = Math.max(0, s.shootAnim - dt * 2.5);
        shooterRig.rightArm.rotation.x = -2.2 + (1 - s.shootAnim) * 0.8;
      } else {
        shooterRig.rightArm.rotation.x = THREE.MathUtils.damp(
          shooterRig.rightArm.rotation.x,
          -1.05,
          10,
          dt
        );
      }

      hoopGroup.position.set(mapX(s.rimX) + 0.55, mapY(s.rimY) - 3.05, 0);
      ballMesh.visible = s.inAir;
      ballMesh.position.set(mapX(s.bx), mapY(s.by), 0);
      ballMesh.rotation.z -= s.inAir ? dt * 6 : 0;
      ballShadow.position.set(mapX(s.bx), 0.03, 0);

      const rad = (s.angle * Math.PI) / 180;
      const spd = 590 + s.power * 5.2;
      const vx0 = Math.cos(rad) * spd;
      const vy0 = -Math.sin(rad) * spd;
      for (let i = 0; i < arcDots.length; i++) {
        arcDots[i].visible = !s.inAir;
        if (!s.inAir) {
          const tt = (i + 1) * 0.095;
          const ax = 165 + vx0 * tt;
          const ay = 375 + vy0 * tt + 0.5 * 920 * tt * tt;
          arcDots[i].position.set(mapX(ax), mapY(ay), 0);
        }
      }
    });
    loop.start();

    return () => {
      loop.stop();
      window.removeEventListener('resize', handleResize);
      studio.dispose();
    };
  }, [finishGame, timeLeft]);

  const handleStart = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      setTournament(createTournamentBracket('hoops', userTeam));
    } else {
      setTournament(null);
    }
    resetCourt(levelCfgRef.current);
    setShellState('playing');
  };

  const handleRestart = () => {
    sound.playClick();
    if (matchMode === 'multiplayer' && mpRoom) {
      mp.rematch();
      return;
    }
    if (matchMode === 'tournament' && tournament?.eliminated) {
      setTournament(createTournamentBracket('hoops', userTeam));
    }
    resetCourt(levelCfgRef.current);
    setShellState('playing');
  };

  const handleNextLevel = () => {
    sound.playClick();
    if (matchMode === 'tournament') {
      resetCourt(levelCfgRef.current);
      setShellState('playing');
      return;
    }
    const nextLvl = Math.min(ARCADE_MAX_LEVEL, selectedLevel + 1);
    setSelectedLevel(nextLvl);
    const nextCfg = getHoopsLevelConfig(nextLvl);
    levelCfgRef.current = nextCfg;
    resetCourt(nextCfg);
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
          <strong className="text-[#EA580C]">{mpRivalScore}</strong>
        </div>
      ) : (
        matchMode !== 'practice' && (
          <div>
            <span className="text-[#5F5E5B] mr-1">Goal</span>
            <strong className="text-[#EA580C]">{levelCfg.goalPoints}</strong>
          </div>
        )
      )}
      {matchMode !== 'practice' && (
        <div>
          <span className="text-[#5F5E5B] mr-1">Clock</span>
          <strong className="text-[#17171A]">{timeLeft}s</strong>
        </div>
      )}
      <div>
        <span className="text-[#5F5E5B] mr-1">Streak</span>
        <strong className="text-[#15803D]">{streak}</strong>
      </div>
    </div>
  );

  const titleSetup = (
    <SportsSetupPanel
      sport="hoops"
      mode={matchMode}
      onChangeMode={setMatchMode}
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={ARCADE_MAX_LEVEL}
      accentColor={game.accentColor}
      levelSubtitle={`${levelCfg.tierName} · Score ${levelCfg.goalPoints} pts in 60s`}
      onChangeLevel={setSelectedLevel}
      teams={HOOPS_TEAMS}
      selectedTeamId={selectedTeamId}
      onSelectTeam={handleSelectTeam}
      availablePlayers={userTeam.players}
      selectedPlayerId={activePlayer.id}
      onSelectPlayer={setSelectedPlayerId}
      rivalTeam={rivalTeam}
      multiplayerLobbyContent={
        <MultiplayerLobbyPanel
          sport="hoops"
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
        <div className="relative w-full aspect-[16/9] min-h-[260px] rounded-2xl overflow-hidden border border-[#E4E2DC] bg-[#0F172A] shadow-sm">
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
                    ? 'Practice Court'
                    : `Lv ${levelCfg.level}`}
            </div>
          </div>

          {waitingRival && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-[#0F172A]/85 p-4">
              <div className="bg-white border border-[#E4E2DC] rounded-2xl p-5 text-center max-w-xs space-y-2">
                <div className="text-xs font-bold text-[#EA580C]">Your Score: {score} pts</div>
                <p className="text-xs text-[#5F5E5B]">
                  Waiting for {mpRivalName} ({mpRivalScore ?? 0} pts) to finish their clock...
                </p>
              </div>
            </div>
          )}

          <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none">
            <div className="px-3 py-1 rounded-lg bg-[#17171A]/90 text-white text-xs font-bold whitespace-nowrap">
              {callText}
            </div>
          </div>
        </div>

        <div className="w-full bg-white border border-[#E4E2DC] rounded-xl p-3 grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <label className="sm:col-span-4 flex flex-col gap-1 text-xs font-semibold text-[#17171A]">
            <span className="flex justify-between font-mono-tabular">
              <span>Arc Angle</span>
              <span>{angleDeg}°</span>
            </span>
            <input
              type="range"
              min={30}
              max={75}
              value={angleDeg}
              onChange={(e) => setAngleDeg(Number(e.target.value))}
              className="accent-[#EA580C] cursor-pointer"
            />
          </label>

          <label className="sm:col-span-4 flex flex-col gap-1 text-xs font-semibold text-[#17171A]">
            <span className="flex justify-between font-mono-tabular">
              <span>Shot Power</span>
              <span>{powerPct}%</span>
            </span>
            <input
              type="range"
              min={35}
              max={100}
              value={powerPct}
              onChange={(e) => setPowerPct(Number(e.target.value))}
              className="accent-[#EA580C] cursor-pointer"
            />
          </label>

          <div className="sm:col-span-4 flex gap-2">
            <button
              type="button"
              onClick={shootBall}
              style={{ backgroundColor: game.accentColor }}
              className="flex-1 min-h-[46px] px-4 py-2 rounded-xl text-white font-display font-bold text-sm hover:opacity-90 active:scale-[0.98] cursor-pointer touch-manipulation"
            >
              Shoot (Space)
            </button>
            {matchMode === 'practice' && (
              <button
                type="button"
                onClick={finishGame}
                className="min-h-[46px] px-3 py-2 rounded-xl bg-[#F7F6F2] border border-[#E4E2DC] text-xs font-bold text-[#17171A] cursor-pointer"
              >
                End
              </button>
            )}
          </div>
        </div>
      </div>
    </GameShell>
  );
};
