import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Delete, RefreshCw } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { SpellBeeAnswerKeyView } from '../components/EduAnswerKeyViews';
import { LevelSelector } from '../components/LevelSelector';
import { getGameById } from '../data/gameCatalog';
import {
  getSpellBeeMaxScore,
  getSpellBeePuzzleForLevel,
  getSpellBeeRank,
  isPangram,
  validateSpellBeeWord,
} from '../logic/spellBeeLogic';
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

const HEX_POSITIONS = [
  { x: 110, y: 42 },
  { x: 170, y: 76 },
  { x: 170, y: 144 },
  { x: 110, y: 178 },
  { x: 50, y: 144 },
  { x: 50, y: 76 },
];

function hexPoints(cx: number, cy: number, r = 32): string {
  const pts: string[] = [];
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI / 180) * (60 * i);
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(1)},${(cy + r * Math.sin(angle)).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const SpellBeeGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('spellbee');
  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [selectedLevel, setSelectedLevel] = useState(() => Math.max(1, highestLevel));
  const puzzle = useMemo(() => getSpellBeePuzzleForLevel(selectedLevel), [selectedLevel]);
  const [outerLetters, setOuterLetters] = useState<string[]>(puzzle.outer);
  const [guess, setGuess] = useState('');
  const [foundWords, setFoundWords] = useState<string[]>([]);
  const [score, setScore] = useState(0);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const maxScore = useMemo(() => getSpellBeeMaxScore(puzzle), [puzzle]);
  const rank = useMemo(() => getSpellBeeRank(score, maxScore), [score, maxScore]);

  const loadLevel = useCallback((lvl: number) => {
    const next = getSpellBeePuzzleForLevel(lvl);
    setSelectedLevel(lvl);
    setOuterLetters([...next.outer]);
    setGuess('');
    setFoundWords([]);
    setScore(0);
    setNotice(null);
    setSummary(null);
  }, []);

  const shuffleOuter = useCallback(() => {
    sound.playClick();
    setOuterLetters((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
  }, []);

  const submitWord = useCallback(() => {
    if (shellState !== 'playing') return;
    const res = validateSpellBeeWord(guess, puzzle, foundWords);
    if (!res.valid) {
      sound.playError();
      setNotice({ text: res.reason, ok: false });
      setGuess('');
      return;
    }

    const nextScore = score + res.points;
    const nextFound = [res.word, ...foundWords];
    setFoundWords(nextFound);
    setScore(nextScore);
    setGuess('');

    if (res.isPangram) {
      sound.playVictory();
      setNotice({ text: `Pangram! +${res.points} pts`, ok: true });
    } else {
      sound.playSuccess();
      setNotice({ text: `${res.word} +${res.points}`, ok: true });
    }

    if (nextFound.length === puzzle.words.length) {
      onFinishRun(nextScore, true, selectedLevel);
      setSummary({
        won: true,
        headline: `Level ${selectedLevel} · Queen Bee!`,
        subline: `You discovered all ${puzzle.words.length} words in ${puzzle.title}.`,
        score: nextScore,
        stats: [
          { label: 'Score', value: nextScore },
          { label: 'Words', value: nextFound.length },
          { label: 'Rank', value: 'Queen Bee' },
        ],
        canAdvanceLevel: true,
        nextLevelLabel: `Next: Level ${selectedLevel + 1}`,
      });
      setShellState('gameover');
    }
  }, [shellState, guess, puzzle, foundWords, score, onFinishRun, selectedLevel]);

  const handleFinishSession = () => {
    const won = score >= Math.round(maxScore * 0.2) || foundWords.length >= 5;
    onFinishRun(score, won, selectedLevel);
    setSummary({
      won,
      headline: won ? `Level ${selectedLevel} Cleared!` : `${rank} Rank`,
      subline: `Found ${foundWords.length} of ${puzzle.words.length} words in ${puzzle.title}.`,
      score,
      stats: [
        { label: 'Score', value: score },
        { label: 'Words', value: `${foundWords.length}/${puzzle.words.length}` },
        { label: 'Rank', value: rank },
      ],
      canAdvanceLevel: won,
      nextLevelLabel: won ? `Next: Level ${selectedLevel + 1}` : undefined,
    });
    setShellState('gameover');
  };

  useEffect(() => {
    if (shellState !== 'playing') return;
    const allowed = new Set([puzzle.center, ...puzzle.outer]);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toUpperCase();
      if (/^[A-Z]$/.test(key)) {
        e.preventDefault();
        if (allowed.has(key)) {
          setGuess((g) => (g.length < 14 ? g + key : g));
          setNotice(null);
        } else {
          setNotice({ text: `"${key}" is not in the hive`, ok: false });
        }
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setGuess((g) => g.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitWord();
      } else if (e.key === ' ') {
        e.preventDefault();
        shuffleOuter();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, puzzle, submitWord, shuffleOuter]);

  const setupPanel = (
    <LevelSelector
      level={selectedLevel}
      highestLevel={highestLevel}
      maxLevels={null}
      accentColor={game.accentColor}
      subtitle={`${puzzle.title} · ${puzzle.words.length} hive words`}
      onChangeLevel={loadLevel}
    />
  );

  const progressPct = Math.min(100, Math.round((score / Math.max(1, maxScore)) * 100));

  return (
    <GameShell
      game={game}
      shellState={shellState}
      bestScore={bestScore}
      muted={muted}
      allowPKeyPause={false}
      onToggleMute={onToggleMute}
      onStart={() => {
        sound.playClick();
        loadLevel(selectedLevel);
        setShellState('playing');
      }}
      onPauseToggle={() =>
        setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      }
      onRestart={() => {
        sound.playClick();
        loadLevel(selectedLevel);
        setShellState('playing');
      }}
      onNextLevel={() => {
        sound.playClick();
        loadLevel(selectedLevel + 1);
        setShellState('playing');
      }}
      onBackToHub={onBackToHub}
      summary={summary}
      titleSetupContent={setupPanel}
      answerKeyContent={
        <SpellBeeAnswerKeyView
          level={selectedLevel}
          puzzle={puzzle}
          foundWords={foundWords}
        />
      }
      hudContent={
        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm font-mono-tabular">
          <div>
            <span className="text-[#5F5E5B] mr-1">Lv</span>
            <strong className="text-[#17171A]">{selectedLevel} · ∞</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Score</span>
            <strong className="text-[#17171A]">{score}</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Rank</span>
            <strong className="text-[#D97706]">{rank}</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Words</span>
            <strong className="text-[#17171A]">
              {foundWords.length}/{puzzle.words.length}
            </strong>
          </div>
        </div>
      }
    >
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Honeycomb Input Column */}
        <div className="md:col-span-6 bg-white border border-[#E4E2DC] rounded-2xl p-6 flex flex-col items-center">
          <div className="w-full mb-4">
            <div className="flex items-center justify-between text-xs font-medium text-[#5F5E5B] mb-1.5">
              <span>{puzzle.title}</span>
              <span className="font-mono-tabular">
                {rank} · {score} / {maxScore} pts
              </span>
            </div>
            <div className="h-2 w-full bg-[#F7F6F2] rounded-full overflow-hidden border border-[#E4E2DC]">
              <div
                className="h-full bg-[#D97706] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          {/* Typed Word Preview */}
          <div className="h-12 flex items-center justify-center mb-1">
            {guess ? (
              <span
                data-testid="spellbee-input"
                className="font-display text-2xl sm:text-3xl font-extrabold tracking-widest uppercase"
              >
                {guess.split('').map((ch, i) => (
                  <span
                    key={i}
                    className={
                      ch === puzzle.center ? 'text-[#D97706]' : 'text-[#17171A]'
                    }
                  >
                    {ch}
                  </span>
                ))}
              </span>
            ) : (
              <span className="text-sm text-[#9CA3AF]">
                Type or click letters...
              </span>
            )}
          </div>

          <div className="h-6 text-xs font-semibold mb-3">
            {notice && (
              <span className={notice.ok ? 'text-[#15803D]' : 'text-[#DC2626]'}>
                {notice.text}
              </span>
            )}
          </div>

          {/* Interactive 7-Hex SVG Honeycomb */}
          <svg
            viewBox="0 0 220 220"
            className="w-56 h-56 mb-4 select-none"
            role="group"
            aria-label="Spell Bee letter honeycomb"
          >
            {/* Center Gold Hex */}
            <g
              role="button"
              tabIndex={0}
              aria-label={`Center letter ${puzzle.center}`}
              onClick={() => {
                sound.playClick();
                setGuess((g) => (g.length < 14 ? g + puzzle.center : g));
                setNotice(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setGuess((g) => (g.length < 14 ? g + puzzle.center : g));
                }
              }}
              className="cursor-pointer hover:opacity-90"
            >
              <polygon
                points={hexPoints(110, 110, 32)}
                fill="#F59E0B"
                stroke="#17171A"
                strokeWidth="2.5"
              />
              <text
                x="110"
                y="112"
                textAnchor="middle"
                dominantBaseline="central"
                className="font-display font-extrabold text-2xl fill-[#17171A] pointer-events-none"
              >
                {puzzle.center}
              </text>
            </g>

            {/* 6 Outer Hexes */}
            {outerLetters.map((letter, idx) => {
              const pos = HEX_POSITIONS[idx];
              return (
                <g
                  key={`${letter}-${idx}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`Letter ${letter}`}
                  onClick={() => {
                    sound.playClick();
                    setGuess((g) => (g.length < 14 ? g + letter : g));
                    setNotice(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setGuess((g) => (g.length < 14 ? g + letter : g));
                    }
                  }}
                  className="cursor-pointer hover:opacity-85"
                >
                  <polygon
                    points={hexPoints(pos.x, pos.y, 30)}
                    fill="#F7F6F2"
                    stroke="#17171A"
                    strokeWidth="2"
                  />
                  <text
                    x={pos.x}
                    y={pos.y + 2}
                    textAnchor="middle"
                    dominantBaseline="central"
                    className="font-display font-bold text-xl fill-[#17171A] pointer-events-none"
                  >
                    {letter}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Controls */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setGuess((g) => g.slice(0, -1));
              }}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 text-sm font-semibold bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl border border-[#E4E2DC] cursor-pointer touch-manipulation select-none"
            >
              <Delete className="w-4 h-4" />
              <span>Delete</span>
            </button>
            <button
              type="button"
              aria-label="Shuffle outer letters"
              onClick={shuffleOuter}
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center p-2.5 bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl border border-[#E4E2DC] cursor-pointer touch-manipulation"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={submitWord}
              className="min-h-[44px] px-5 py-2 text-sm font-semibold text-white bg-[#17171A] hover:bg-[#D97706] rounded-xl transition-colors cursor-pointer touch-manipulation select-none"
            >
              Enter
            </button>
          </div>
        </div>

        {/* Found Words Panel */}
        <div className="md:col-span-6 bg-white border border-[#E4E2DC] rounded-2xl p-5 sm:p-6 flex flex-col min-h-[220px] md:min-h-[380px]">
          <div className="flex items-center justify-between gap-2 pb-3 mb-4 border-b border-[#E4E2DC]">
            <h3 className="font-display text-lg font-bold text-[#17171A]">
              Found Words ({foundWords.length})
            </h3>
            <button
              type="button"
              onClick={handleFinishSession}
              className="min-h-[40px] px-3 py-1.5 text-xs font-semibold text-[#17171A] bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-lg cursor-pointer touch-manipulation"
            >
              Finish & Save
            </button>
          </div>

          {foundWords.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-sm text-[#5F5E5B] px-4 py-4">
              <p className="mb-1 font-medium text-[#17171A]">No words discovered yet</p>
              <p className="text-xs">
                Words must be 4+ letters and always include the golden center letter{' '}
                <strong>{puzzle.center}</strong>.
              </p>
            </div>
          ) : (
            <ul className="grid grid-cols-2 sm:grid-cols-3 gap-2 content-start overflow-y-auto max-h-48 md:max-h-72">
              {foundWords.map((w) => {
                const pangram = isPangram(w, puzzle);
                return (
                  <li
                    key={w}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold border ${
                      pangram
                        ? 'bg-amber-50 border-amber-400 text-amber-900'
                        : 'bg-[#F7F6F2] border-[#E4E2DC] text-[#17171A]'
                    }`}
                  >
                    {w}
                  </li>
                );
              })}
            </ul>
          )}

          <div className="mt-auto pt-4 border-t border-[#E4E2DC] flex items-center justify-between text-xs text-[#5F5E5B]">
            <span>Reach 20% pts or 5 words to unlock Lv {selectedLevel + 1}</span>
            <span className="font-mono-tabular font-semibold text-[#17171A]">
              Lv {selectedLevel} · ∞
            </span>
          </div>
        </div>
      </div>
    </GameShell>
  );
};
