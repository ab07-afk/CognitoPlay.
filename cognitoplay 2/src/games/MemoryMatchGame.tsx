import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameShell } from '../components/GameShell';
import { MemorySymbolSvg } from '../components/GameArtwork';
import { MemoryAnswerKeyView } from '../components/EduAnswerKeyViews';
import { LevelSelector } from '../components/LevelSelector';
import { getGameById } from '../data/gameCatalog';
import { getMemoryLevelConfig } from '../logic/levels';
import {
  calculateMemoryScore,
  createMemoryDeck,
  getPairCount,
  type MemoryCard,
  type MemoryGridPreset,
  type MemoryTheme,
} from '../logic/memoryLogic';
import { sound } from '../logic/sound';
import type { GameShellState, RunSummary } from '../types/game';

interface Props {
  bestScore: number;
  highestLevel: number;
  muted: boolean;
  autostart?: boolean;
  onToggleMute: () => void;
  onFinishRun: (score: number, won: boolean, levelPlayed: number) => void;
  onBackToHub: () => void;
}

export const MemoryMatchGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('memory');
  const [selectedLevel, setSelectedLevel] = useState(() => Math.max(1, highestLevel));
  const initialCfg = getMemoryLevelConfig(selectedLevel);
  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [preset, setPreset] = useState<MemoryGridPreset>(initialCfg.preset);
  const [theme, setTheme] = useState<MemoryTheme>(initialCfg.theme);
  const [cards, setCards] = useState<MemoryCard[]>(() =>
    createMemoryDeck(initialCfg.preset, initialCfg.theme)
  );
  const [flippedIndices, setFlippedIndices] = useState<number[]>([]);
  const [moves, setMoves] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const lockRef = useRef(false);

  const resetBoard = useCallback(
    (nextPreset: MemoryGridPreset = preset, nextTheme: MemoryTheme = theme) => {
      lockRef.current = false;
      setCards(createMemoryDeck(nextPreset, nextTheme));
      setFlippedIndices([]);
      setMoves(0);
      setStreak(0);
      setBestStreak(0);
      setElapsed(0);
      setSummary(null);
    },
    [preset, theme]
  );

  const handleSelectLevel = useCallback(
    (lvl: number) => {
      const cfg = getMemoryLevelConfig(lvl);
      setSelectedLevel(lvl);
      setPreset(cfg.preset);
      setTheme(cfg.theme);
      resetBoard(cfg.preset, cfg.theme);
    },
    [resetBoard]
  );

  const handleStart = useCallback(() => {
    setShellState('playing');
    sound.playClick();
  }, []);

  const handleRestart = useCallback(() => {
    resetBoard(preset, theme);
    setShellState('playing');
    sound.playClick();
  }, [preset, theme, resetBoard]);

  const handlePauseToggle = useCallback(() => {
    setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s));
  }, []);

  useEffect(() => {
    if (shellState !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsed((t) => t + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [shellState]);

  const handleCardClick = (index: number) => {
    if (shellState !== 'playing' || lockRef.current) return;
    const target = cards[index];
    if (!target || target.matched || flippedIndices.includes(index)) return;

    sound.playFlip();
    const nextFlipped = [...flippedIndices, index];
    setFlippedIndices(nextFlipped);

    if (nextFlipped.length === 2) {
      lockRef.current = true;
      const [iA, iB] = nextFlipped;
      const cardA = cards[iA];
      const cardB = cards[iB];
      const nextMoves = moves + 1;
      setMoves(nextMoves);

      if (cardA.symbolKey === cardB.symbolKey) {
        const nextStreak = streak + 1;
        const nextBestStreak = Math.max(bestStreak, nextStreak);
        setStreak(nextStreak);
        setBestStreak(nextBestStreak);

        window.setTimeout(() => {
          sound.playMatch();
          setCards((prev) => {
            const updated = prev.map((c, idx) =>
              idx === iA || idx === iB ? { ...c, matched: true } : c
            );
            const allMatched = updated.every((c) => c.matched);
            if (allMatched) {
              const pairs = getPairCount(preset);
              const finalScore = calculateMemoryScore(pairs, nextMoves, elapsed);
              sound.playVictory();
              onFinishRun(finalScore, true, selectedLevel);
              setSummary({
                won: true,
                headline: `Level ${selectedLevel} Cleared!`,
                subline: `Matched all ${pairs} pairs in ${nextMoves} moves.`,
                score: finalScore,
                stats: [
                  { label: 'Score', value: finalScore },
                  { label: 'Moves', value: nextMoves },
                  { label: 'Level', value: `Lv ${selectedLevel}` },
                ],
                canAdvanceLevel: true,
                nextLevelLabel: `Next: Level ${selectedLevel + 1}`,
              });
              setShellState('gameover');
            }
            return updated;
          });
          setFlippedIndices([]);
          lockRef.current = false;
        }, 280);
      } else {
        setStreak(0);
        window.setTimeout(() => {
          setFlippedIndices([]);
          lockRef.current = false;
        }, 720);
      }
    }
  };

  const matchedPairs = cards.filter((c) => c.matched).length / 2;
  const totalPairs = cards.length / 2;
  const gridColsClass =
    preset === '6x4'
      ? 'grid-cols-4 sm:grid-cols-6 max-w-2xl'
      : 'grid-cols-4 max-w-lg';

  const setupPanel = (
    <div className="space-y-2.5">
      <LevelSelector
        level={selectedLevel}
        highestLevel={highestLevel}
        maxLevels={null}
        accentColor={game.accentColor}
        subtitle={`Board ${preset} · ${theme.charAt(0).toUpperCase() + theme.slice(1)} Deck`}
        onChangeLevel={handleSelectLevel}
      />
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5F5E5B]">Grid Size</span>
          <div className="flex gap-1">
            {(['4x3', '4x4', '6x4'] as MemoryGridPreset[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => {
                  setPreset(p);
                  resetBoard(p, theme);
                }}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  preset === p
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-white text-[#17171A] border border-[#E4E2DC]'
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#5F5E5B]">Deck Theme</span>
          <div className="flex gap-1">
            {(
              [
                { id: 'nature', label: 'Nature' },
                { id: 'science', label: 'Science' },
                { id: 'landmarks', label: 'World' },
              ] as { id: MemoryTheme; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTheme(t.id);
                  resetBoard(preset, t.id);
                }}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  theme === t.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-white text-[#17171A] border border-[#E4E2DC]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <GameShell
      game={game}
      shellState={shellState}
      bestScore={bestScore}
      muted={muted}
      onToggleMute={onToggleMute}
      onStart={handleStart}
      onPauseToggle={handlePauseToggle}
      onRestart={handleRestart}
      onNextLevel={() => {
        const nextLvl = selectedLevel + 1;
        const cfg = getMemoryLevelConfig(nextLvl);
        setSelectedLevel(nextLvl);
        setPreset(cfg.preset);
        setTheme(cfg.theme);
        resetBoard(cfg.preset, cfg.theme);
        setShellState('playing');
        sound.playClick();
      }}
      onBackToHub={onBackToHub}
      summary={summary}
      titleSetupContent={setupPanel}
      answerKeyContent={
        <MemoryAnswerKeyView level={selectedLevel} preset={preset} cards={cards} />
      }
      hudContent={
        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm font-mono-tabular">
          <div>
            <span className="text-[#5F5E5B] mr-1">Lv</span>
            <strong className="text-[#17171A]">{selectedLevel} · ∞</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Pairs</span>
            <strong className="text-[#17171A]">
              {matchedPairs}/{totalPairs}
            </strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Moves</span>
            <strong className="text-[#17171A]">{moves}</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Time</span>
            <strong className="text-[#17171A]">{elapsed}s</strong>
          </div>
        </div>
      }
    >
      <div className="w-full flex flex-col items-center justify-center py-2">
        <div className="mb-3 flex items-center gap-4 text-xs font-medium text-[#5F5E5B]">
          <span>
            Streak:{' '}
            <strong className="font-mono-tabular text-[#2563EB]">{streak}×</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Best Streak:{' '}
            <strong className="font-mono-tabular text-[#17171A]">{bestStreak}×</strong>
          </span>
        </div>

        <div className={`grid gap-2 sm:gap-3 w-full mx-auto ${gridColsClass}`}>
          {cards.map((card, index) => {
            const isFaceUp = card.matched || flippedIndices.includes(index);
            return (
              <button
                key={card.uid}
                type="button"
                aria-label={isFaceUp ? card.label : `Memory card ${index + 1}`}
                aria-pressed={isFaceUp}
                disabled={card.matched}
                onClick={() => handleCardClick(index)}
                className="perspective-1000 aspect-[4/4.4] w-full cursor-pointer focus-visible:outline-2 focus-visible:outline-[#2563EB] rounded-xl touch-manipulation select-none"
              >
                <div
                  className={`relative w-full h-full preserve-3d transition-transform duration-300 ${
                    isFaceUp ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Card Back */}
                  <div className="absolute inset-0 backface-hidden rounded-xl bg-[#1E293B] border-2 border-[#17171A] flex items-center justify-center shadow-sm hover:bg-[#334155] transition-colors">
                    <div className="w-7 h-7 rounded-lg border border-white/25 flex items-center justify-center text-white/60 font-display font-bold text-sm">
                      ?
                    </div>
                  </div>

                  {/* Card Front */}
                  <div
                    className={`absolute inset-0 backface-hidden rotate-y-180 rounded-xl border-2 flex flex-col items-center justify-center p-1.5 sm:p-2 transition-colors ${
                      card.matched
                        ? 'bg-emerald-50 border-emerald-600'
                        : 'bg-white border-[#17171A]'
                    }`}
                  >
                    <MemorySymbolSvg symbolKey={card.symbolKey} color={card.color} />
                    <span className="mt-1 sm:mt-1.5 text-[10px] sm:text-[11px] font-semibold text-[#17171A] truncate max-w-full">
                      {card.label}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </GameShell>
  );
};
