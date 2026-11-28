import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Delete, Lightbulb } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { WordleAnswerKeyView } from '../components/EduAnswerKeyViews';
import { LevelSelector } from '../components/LevelSelector';
import { getGameById } from '../data/gameCatalog';
import {
  evaluateWordleGuess,
  getWordleTargetForLevel,
  isValidWordleGuess,
  mergeKeyboardStates,
  type LetterState,
} from '../logic/wordleLogic';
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

const KEYBOARD_ROWS = [
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L'],
  ['ENTER', 'Z', 'X', 'C', 'V', 'B', 'N', 'M', 'BACK'],
];

interface GuessRow {
  word: string;
  states: LetterState[];
}

export const WordleQuestGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('wordle');
  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [selectedLevel, setSelectedLevel] = useState(() => Math.max(1, highestLevel));
  const target = useMemo(() => getWordleTargetForLevel(selectedLevel), [selectedLevel]);

  const [guesses, setGuesses] = useState<GuessRow[]>([]);
  const [currentGuess, setCurrentGuess] = useState('');
  const [shakeRow, setShakeRow] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [hintUsed, setHintUsed] = useState(false);
  const [summary, setSummary] = useState<RunSummary | null>(null);

  const keyStates = useMemo(() => mergeKeyboardStates(guesses), [guesses]);

  const startLevelWord = useCallback((nextLvl: number) => {
    setSelectedLevel(nextLvl);
    setGuesses([]);
    setCurrentGuess('');
    setShakeRow(false);
    setMessage(null);
    setHintUsed(false);
    setSummary(null);
    setShellState('playing');
  }, []);

  const triggerShake = (msg: string) => {
    setMessage(msg);
    setShakeRow(true);
    sound.playError();
    window.setTimeout(() => setShakeRow(false), 380);
  };

  const handleSubmitGuess = useCallback(() => {
    if (shellState !== 'playing') return;
    if (currentGuess.length < 5) {
      triggerShake('Enter all 5 letters');
      return;
    }
    if (!isValidWordleGuess(currentGuess)) {
      triggerShake('Not in word dictionary');
      return;
    }

    const states = evaluateWordleGuess(currentGuess, target.word);
    const nextGuesses = [...guesses, { word: currentGuess, states }];
    setGuesses(nextGuesses);
    setCurrentGuess('');
    setMessage(null);

    const isWin = currentGuess === target.word;
    if (isWin) {
      const score = Math.max(100, (7 - nextGuesses.length) * 150 - (hintUsed ? 50 : 0));
      sound.playVictory();
      onFinishRun(score, true, selectedLevel);
      window.setTimeout(() => {
        setSummary({
          won: true,
          headline: `Level ${selectedLevel} Solved!`,
          subline: `${target.word}: ${target.clue}`,
          score,
          stats: [
            { label: 'Word', value: target.word },
            { label: 'Attempts', value: `${nextGuesses.length}/6` },
            { label: 'Level', value: `Lv ${selectedLevel}` },
          ],
          canAdvanceLevel: true,
          nextLevelLabel: `Next: Level ${selectedLevel + 1}`,
        });
        setShellState('gameover');
      }, 420);
      return;
    }

    if (nextGuesses.length >= 6) {
      sound.playWicket();
      onFinishRun(0, false, selectedLevel);
      window.setTimeout(() => {
        setSummary({
          won: false,
          headline: `Word Was ${target.word}`,
          subline: target.clue,
          score: 0,
          stats: [
            { label: 'Word', value: target.word },
            { label: 'Attempts', value: '6/6' },
            { label: 'Level', value: `Lv ${selectedLevel}` },
          ],
        });
        setShellState('gameover');
      }, 420);
      return;
    }

    sound.playSuccess();
  }, [shellState, currentGuess, target, guesses, hintUsed, onFinishRun, selectedLevel]);

  const handleKeyInput = useCallback(
    (key: string) => {
      if (shellState !== 'playing') return;
      if (key === 'ENTER') {
        handleSubmitGuess();
      } else if (key === 'BACK') {
        setCurrentGuess((g) => g.slice(0, -1));
        setMessage(null);
      } else if (/^[A-Z]$/.test(key)) {
        sound.playClick();
        setCurrentGuess((g) => (g.length < 5 ? g + key : g));
        setMessage(null);
      }
    },
    [shellState, handleSubmitGuess]
  );

  useEffect(() => {
    if (shellState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'Enter') {
        e.preventDefault();
        handleKeyInput('ENTER');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleKeyInput('BACK');
      } else {
        const up = e.key.toUpperCase();
        if (/^[A-Z]$/.test(up)) {
          e.preventDefault();
          handleKeyInput(up);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, handleKeyInput]);

  const tileClasses = (state: LetterState, filled: boolean) => {
    if (state === 'correct') return 'bg-[#15803D] border-[#15803D] text-white';
    if (state === 'present') return 'bg-[#D97706] border-[#D97706] text-white';
    if (state === 'absent') return 'bg-[#5F5E5B] border-[#5F5E5B] text-white';
    return filled
      ? 'bg-white border-[#17171A] text-[#17171A] animate-pop'
      : 'bg-white border-[#D4D1C8] text-[#17171A]';
  };

  const keyClasses = (letter: string) => {
    const st = keyStates[letter];
    if (st === 'correct') return 'bg-[#15803D] text-white border-[#15803D]';
    if (st === 'present') return 'bg-[#D97706] text-white border-[#D97706]';
    if (st === 'absent') return 'bg-[#5F5E5B] text-white border-[#5F5E5B]';
    return 'bg-white text-[#17171A] border-[#D4D1C8] hover:bg-[#ECEAE3]';
  };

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
        startLevelWord(selectedLevel);
      }}
      onPauseToggle={() =>
        setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      }
      onRestart={() => {
        sound.playClick();
        startLevelWord(selectedLevel);
      }}
      onNextLevel={() => {
        sound.playClick();
        startLevelWord(selectedLevel + 1);
      }}
      onBackToHub={onBackToHub}
      summary={summary}
      answerKeyContent={
        <WordleAnswerKeyView
          level={selectedLevel}
          target={target}
          attemptsCount={guesses.length}
        />
      }
      titleSetupContent={
        <LevelSelector
          level={selectedLevel}
          highestLevel={highestLevel}
          maxLevels={null}
          accentColor={game.accentColor}
          subtitle="5-letter word deduction · Endless levels"
          onChangeLevel={setSelectedLevel}
        />
      }
      hudContent={
        <div className="flex items-center gap-3 sm:gap-4 text-xs sm:text-sm font-mono-tabular">
          <div>
            <span className="text-[#5F5E5B] mr-1">Lv</span>
            <strong className="text-[#17171A]">{selectedLevel} · ∞</strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Guess</span>
            <strong className="text-[#17171A]">{Math.min(6, guesses.length + 1)}/6</strong>
          </div>
          <button
            type="button"
            disabled={hintUsed}
            onClick={() => {
              setHintUsed(true);
              setMessage(`Clue: ${target.clue}`);
              sound.playClick();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-md bg-[#F7F6F2] hover:bg-[#ECEAE3] disabled:opacity-50 cursor-pointer"
          >
            <Lightbulb className="w-3.5 h-3.5 text-[#D97706]" />
            <span>Clue</span>
          </button>
        </div>
      }
    >
      <div className="w-full max-w-md flex flex-col items-center">
        {/* Status / Clue Banner */}
        <div className="h-7 mb-2 flex items-center justify-center text-xs font-semibold text-center">
          {message ? (
            <span className="px-3 py-1 rounded-md bg-[#17171A] text-white">{message}</span>
          ) : (
            <span className="text-[#5F5E5B]">
              Green = Exact · Amber = Wrong Spot · Gray = Not in Word
            </span>
          )}
        </div>

        {/* 6x5 Wordle Grid */}
        <div
          data-testid="wordle-grid"
          className="grid grid-rows-6 gap-1.5 mb-4 sm:mb-5"
          aria-label="Wordle guess grid"
        >
          {Array.from({ length: 6 }).map((_, rowIdx) => {
            const committed = guesses[rowIdx];
            const isActiveRow = rowIdx === guesses.length;
            const letters = committed
              ? committed.word.split('')
              : isActiveRow
                ? currentGuess.padEnd(5, ' ').split('')
                : [' ', ' ', ' ', ' ', ' '];

            return (
              <div
                key={rowIdx}
                className={`grid grid-cols-5 gap-1.5 ${
                  isActiveRow && shakeRow ? 'animate-shake' : ''
                }`}
              >
                {letters.map((ch, colIdx) => {
                  const char = ch === ' ' ? '' : ch;
                  const st: LetterState = committed ? committed.states[colIdx] : 'empty';
                  return (
                    <div
                      key={colIdx}
                      aria-label={
                        char ? `${char} ${st !== 'empty' ? st : ''}` : 'Empty tile'
                      }
                      className={`w-11 h-11 sm:w-14 sm:h-14 border-2 rounded-lg flex items-center justify-center font-display text-xl sm:text-2xl font-extrabold select-none transition-colors ${tileClasses(
                        st,
                        Boolean(char)
                      )}`}
                    >
                      {char}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>

        {/* On-Screen QWERTY Keyboard */}
        <div className="w-full space-y-1.5" role="group" aria-label="Letter keyboard">
          {KEYBOARD_ROWS.map((row, rIdx) => (
            <div key={rIdx} className="flex justify-center gap-[3px] sm:gap-1">
              {row.map((key) => {
                const isAction = key === 'ENTER' || key === 'BACK';
                return (
                  <button
                    key={key}
                    type="button"
                    aria-label={key === 'BACK' ? 'Backspace' : key}
                    onClick={() => handleKeyInput(key)}
                    className={`h-12 ${
                      isAction ? 'px-2.5 sm:px-3 text-[11px] sm:text-xs' : 'flex-1 max-w-[40px] text-xs sm:text-sm'
                    } font-bold border rounded-lg transition-colors flex items-center justify-center cursor-pointer touch-manipulation select-none ${keyClasses(
                      key
                    )}`}
                  >
                    {key === 'BACK' ? <Delete className="w-4 h-4" /> : key}
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </GameShell>
  );
};
