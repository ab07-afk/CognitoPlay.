import { useCallback, useEffect, useMemo, useState } from 'react';
import { HubView } from './components/HubView';
import { CricketBlitzGame } from './games/CricketBlitzGame';
import { DartTargetGame } from './games/DartTargetGame';
import { HoopsArcGame } from './games/HoopsArcGame';
import { MathSprintGame } from './games/MathSprintGame';
import { MemoryMatchGame } from './games/MemoryMatchGame';
import { ShuttleSmashGame } from './games/ShuttleSmashGame';
import { SpellBeeGame } from './games/SpellBeeGame';
import { StrikeZoneFootballGame } from './games/StrikeZoneFootballGame';
import { TargetRangeGame } from './games/TargetRangeGame';
import { WordleQuestGame } from './games/WordleQuestGame';
import { getGameById } from './data/gameCatalog';
import { sound } from './logic/sound';
import {
  createDefaultStats,
  loadStats,
  recordGameResult,
  saveStats,
} from './logic/storage';
import type { GameId, PlayerStatsStore } from './types/game';

const VALID_GAME_IDS = new Set<GameId>([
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
]);

export default function App() {
  const initialQuery = useMemo(() => {
    if (typeof window === 'undefined') {
      return { game: null as GameId | null, autostart: false, roomCode: '' };
    }
    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const rawRoom = (params.get('room') ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
    const gameParam = params.get('game') as GameId | null;
    if (gameParam && VALID_GAME_IDS.has(gameParam)) {
      return { game: gameParam, autostart: rawRoom ? false : autostart, roomCode: rawRoom };
    }
    if (autostart) {
      return { game: 'cricket' as GameId, autostart: true, roomCode: '' };
    }
    return { game: null as GameId | null, autostart: false, roomCode: '' };
  }, []);

  const [activeGame, setActiveGame] = useState<GameId | null>(initialQuery.game);
  const [autostartGame, setAutostartGame] = useState<boolean>(initialQuery.autostart);
  const [initialRoomCode, setInitialRoomCode] = useState<string>(initialQuery.roomCode);
  const [stats, setStats] = useState<PlayerStatsStore>(() => loadStats());

  useEffect(() => {
    sound.setMuted(stats.muted);
  }, [stats.muted]);

  const handleToggleMute = useCallback(() => {
    setStats((prev) => {
      const next = { ...prev, muted: !prev.muted };
      saveStats(next);
      return next;
    });
  }, []);

  const handleFinishRun = useCallback(
    (gameId: GameId, score: number, won: boolean, levelPlayed = 1) => {
      const def = getGameById(gameId);
      setStats((prev) =>
        recordGameResult(prev, gameId, score, won, levelPlayed, def.maxLevels)
      );
    },
    []
  );

  const handleResetStats = useCallback(() => {
    const fresh = createDefaultStats();
    fresh.muted = stats.muted;
    saveStats(fresh);
    setStats(fresh);
  }, [stats.muted]);

  const handleSelectGame = useCallback((gameId: GameId) => {
    sound.playClick();
    setAutostartGame(false);
    setInitialRoomCode('');
    setActiveGame(gameId);
  }, []);

  const handleBackToHub = useCallback(() => {
    sound.playClick();
    setAutostartGame(false);
    setInitialRoomCode('');
    setActiveGame(null);
  }, []);

  if (!activeGame) {
    return (
      <HubView
        stats={stats}
        onSelectGame={handleSelectGame}
        onToggleMute={handleToggleMute}
        onResetStats={handleResetStats}
      />
    );
  }

  const activeRec = stats.records[activeGame];
  const commonProps = {
    bestScore: activeRec?.bestScore ?? 0,
    highestLevel: activeRec?.highestLevel ?? 1,
    muted: stats.muted,
    autostart: autostartGame,
    onToggleMute: handleToggleMute,
    onBackToHub: handleBackToHub,
  };

  switch (activeGame) {
    case 'cricket':
      return (
        <CricketBlitzGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('cricket', score, won, lvl)}
        />
      );
    case 'football':
      return (
        <StrikeZoneFootballGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('football', score, won, lvl)}
        />
      );
    case 'shooting':
      return (
        <TargetRangeGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('shooting', score, won, lvl)}
        />
      );
    case 'darts':
      return (
        <DartTargetGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('darts', score, won, lvl)}
        />
      );
    case 'badminton':
      return (
        <ShuttleSmashGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('badminton', score, won, lvl)}
        />
      );
    case 'hoops':
      return (
        <HoopsArcGame
          {...commonProps}
          initialRoomCode={initialRoomCode}
          onFinishRun={(score, won, lvl) => handleFinishRun('hoops', score, won, lvl)}
        />
      );
    case 'memory':
      return (
        <MemoryMatchGame
          {...commonProps}
          onFinishRun={(score, won, lvl) => handleFinishRun('memory', score, won, lvl)}
        />
      );
    case 'maths':
      return (
        <MathSprintGame
          {...commonProps}
          onFinishRun={(score, won, lvl) => handleFinishRun('maths', score, won, lvl)}
        />
      );
    case 'spellbee':
      return (
        <SpellBeeGame
          {...commonProps}
          onFinishRun={(score, won, lvl) => handleFinishRun('spellbee', score, won, lvl)}
        />
      );
    case 'wordle':
      return (
        <WordleQuestGame
          {...commonProps}
          onFinishRun={(score, won, lvl) => handleFinishRun('wordle', score, won, lvl)}
        />
      );
  }
}
