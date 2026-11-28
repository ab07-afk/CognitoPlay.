import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Delete } from 'lucide-react';
import { GameShell } from '../components/GameShell';
import { MathAnswerKeyView } from '../components/EduAnswerKeyViews';
import { LevelSelector } from '../components/LevelSelector';
import { getGameById } from '../data/gameCatalog';
import type { MathHistoryEntry } from '../logic/answerKeyLogic';
import { getMathLevelConfig } from '../logic/levels';
import {
  calculateMathPoints,
  generateMathQuestion,
  type MathDifficulty,
  type MathQuestion,
} from '../logic/mathLogic';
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

export const MathSprintGame: React.FC<Props> = ({
  bestScore,
  highestLevel,
  muted,
  autostart = false,
  onToggleMute,
  onFinishRun,
  onBackToHub,
}) => {
  const game = getGameById('maths');
  const [selectedLevel, setSelectedLevel] = useState(() => Math.max(1, highestLevel));
  const levelCfg = getMathLevelConfig(selectedLevel);
  const [shellState, setShellState] = useState<GameShellState>(
    autostart ? 'playing' : 'title'
  );
  const [difficulty, setDifficulty] = useState<MathDifficulty>(levelCfg.difficulty);
  const [question, setQuestion] = useState<MathQuestion>(() =>
    generateMathQuestion(levelCfg.difficulty, 1, Math.random, levelCfg.operandScale)
  );
  const [inputVal, setInputVal] = useState('');
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalAnswered, setTotalAnswered] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [feedback, setFeedback] = useState<{
    type: 'correct' | 'wrong';
    text: string;
  } | null>(null);
  const [history, setHistory] = useState<MathHistoryEntry[]>([]);
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const qIdRef = useRef(1);

  const handleSelectLevel = useCallback((lvl: number) => {
    const cfg = getMathLevelConfig(lvl);
    setSelectedLevel(lvl);
    setDifficulty(cfg.difficulty);
    qIdRef.current = 1;
    setQuestion(generateMathQuestion(cfg.difficulty, 1, Math.random, cfg.operandScale));
  }, []);

  const startRound = useCallback(
    (
      diff: MathDifficulty = difficulty,
      scale: number = levelCfg.operandScale,
      preserveCurrentQuestion = false
    ) => {
      if (!preserveCurrentQuestion) {
        qIdRef.current = 1;
        setQuestion(generateMathQuestion(diff, 1, Math.random, scale));
      }
      setInputVal('');
      setScore(0);
      setStreak(0);
      setBestStreak(0);
      setCorrectCount(0);
      setTotalAnswered(0);
      setTimeLeft(60);
      setFeedback(null);
      setHistory([]);
      setSummary(null);
      setShellState('playing');
    },
    [difficulty, levelCfg.operandScale]
  );

  const finishRound = useCallback(
    (finalScore: number, correct: number, answered: number) => {
      const accuracy = answered > 0 ? Math.round((correct / answered) * 100) : 0;
      const won = correct >= levelCfg.targetCorrect;
      if (won) sound.playVictory();
      else sound.playError();
      onFinishRun(finalScore, won, selectedLevel);
      setSummary({
        won,
        headline: won ? `Level ${selectedLevel} Cleared!` : 'Time Up!',
        subline: won
          ? `Solved ${correct} equations (goal ${levelCfg.targetCorrect}) with ${accuracy}% accuracy.`
          : `Solved ${correct} of ${levelCfg.targetCorrect} required equations on Level ${selectedLevel}.`,
        score: finalScore,
        stats: [
          { label: 'Score', value: finalScore },
          { label: 'Solved', value: `${correct}/${levelCfg.targetCorrect}` },
          { label: 'Level', value: `Lv ${selectedLevel}` },
        ],
        canAdvanceLevel: won,
        nextLevelLabel: won ? `Next: Level ${selectedLevel + 1}` : undefined,
      });
      setShellState('gameover');
    },
    [onFinishRun, levelCfg.targetCorrect, selectedLevel]
  );

  // Countdown timer
  useEffect(() => {
    if (shellState !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [shellState]);

  useEffect(() => {
    if (shellState === 'playing' && timeLeft === 0) {
      finishRound(score, correctCount, totalAnswered);
    }
  }, [timeLeft, shellState, score, correctCount, totalAnswered, finishRound]);

  const submitAnswer = useCallback(() => {
    if (shellState !== 'playing' || inputVal.trim() === '') return;
    const parsed = Number(inputVal);
    if (Number.isNaN(parsed)) return;

    const nextAnswered = totalAnswered + 1;
    setTotalAnswered(nextAnswered);
    const isCorrect = parsed === question.answer;

    setHistory((prev) => [
      {
        id: question.id,
        prompt: question.prompt,
        answer: question.answer,
        userAnswer: parsed,
        correct: isCorrect,
        explanation: question.explanation,
      },
      ...prev,
    ]);

    if (isCorrect) {
      const pts = calculateMathPoints(streak, difficulty);
      const nextStreak = streak + 1;
      setScore((s) => s + pts);
      setStreak(nextStreak);
      setBestStreak((b) => Math.max(b, nextStreak));
      setCorrectCount((c) => c + 1);
      setFeedback({ type: 'correct', text: `Correct +${pts}` });
      sound.playSuccess();
    } else {
      setStreak(0);
      setFeedback({
        type: 'wrong',
        text: `Not quite · ${question.explanation}`,
      });
      sound.playError();
    }

    qIdRef.current += 1;
    setQuestion(generateMathQuestion(difficulty, qIdRef.current, Math.random, levelCfg.operandScale));
    setInputVal('');
  }, [shellState, inputVal, totalAnswered, question, streak, difficulty, levelCfg.operandScale]);

  // Keyboard support for digits, backspace, enter
  useEffect(() => {
    if (shellState !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        setInputVal((v) => (v.length < 5 ? v + e.key : v));
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        setInputVal((v) => v.slice(0, -1));
      } else if (e.key === 'Enter') {
        e.preventDefault();
        submitAnswer();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [shellState, submitAnswer]);

  const setupPanel = (
    <div className="space-y-2.5">
      <LevelSelector
        level={selectedLevel}
        highestLevel={highestLevel}
        maxLevels={null}
        accentColor={game.accentColor}
        subtitle={`Goal: Solve ${levelCfg.targetCorrect} equations · Scale ×${levelCfg.operandScale.toFixed(2)}`}
        onChangeLevel={handleSelectLevel}
      />
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="text-xs font-semibold text-[#5F5E5B]">Difficulty Tier</span>
          <div className="flex gap-1">
            {(
              [
                { id: 'junior', label: 'Junior (+/−)' },
                { id: 'varsity', label: 'Varsity (+/−/×)' },
                { id: 'master', label: 'Master (All)' },
              ] as { id: MathDifficulty; label: string }[]
            ).map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setDifficulty(d.id);
                  qIdRef.current = 1;
                  setQuestion(generateMathQuestion(d.id, 1, Math.random, levelCfg.operandScale));
                }}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md cursor-pointer transition-colors ${
                  difficulty === d.id
                    ? 'bg-[#2563EB] text-white'
                    : 'bg-white text-[#17171A] border border-[#E4E2DC]'
                }`}
              >
                {d.label}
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
      onStart={() => {
        sound.playClick();
        startRound(difficulty, levelCfg.operandScale, true);
      }}
      onPauseToggle={() =>
        setShellState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s))
      }
      onRestart={() => {
        sound.playClick();
        startRound(difficulty, levelCfg.operandScale);
      }}
      onNextLevel={() => {
        const nextLvl = selectedLevel + 1;
        const cfg = getMathLevelConfig(nextLvl);
        setSelectedLevel(nextLvl);
        setDifficulty(cfg.difficulty);
        sound.playClick();
        startRound(cfg.difficulty, cfg.operandScale);
      }}
      onBackToHub={onBackToHub}
      summary={summary}
      titleSetupContent={setupPanel}
      answerKeyContent={
        <MathAnswerKeyView
          level={selectedLevel}
          difficulty={difficulty}
          operandScale={levelCfg.operandScale}
          currentQuestion={question}
          history={history}
          roundFinished={shellState === 'gameover'}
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
            <span className="text-[#5F5E5B] mr-1">Solved</span>
            <strong className="text-[#2563EB]">
              {correctCount}/{levelCfg.targetCorrect}
            </strong>
          </div>
          <div>
            <span className="text-[#5F5E5B] mr-1">Clock</span>
            <strong className={timeLeft <= 10 ? 'text-[#E54826]' : 'text-[#17171A]'}>
              {timeLeft}s
            </strong>
          </div>
        </div>
      }
    >
      <div className="w-full max-w-md bg-white border border-[#E4E2DC] rounded-2xl p-6 sm:p-8 shadow-sm">
        <div className="flex items-center justify-between text-xs font-medium text-[#5F5E5B] mb-5">
          <span className="capitalize">{difficulty} Tier · Lv {selectedLevel}</span>
          <span className="font-mono-tabular">
            Streak {streak}× · Best {bestStreak}×
          </span>
        </div>

        {/* Equation Display */}
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl py-7 px-4 text-center mb-4">
          <div
            data-testid="math-prompt"
            className="font-mono-tabular text-3xl sm:text-4xl font-bold text-[#17171A] tracking-tight mb-4"
          >
            {question.prompt}
          </div>

          <div
            aria-label="Entered answer"
            className="mx-auto w-40 h-12 rounded-xl bg-white border-2 border-[#2563EB] flex items-center justify-center font-mono-tabular text-2xl font-bold text-[#17171A]"
          >
            {inputVal || <span className="text-[#9CA3AF]">_</span>}
          </div>
        </div>

        {/* Feedback Line */}
        <div className="h-6 text-center text-xs font-semibold mb-4">
          {feedback && (
            <span
              className={
                feedback.type === 'correct' ? 'text-[#15803D]' : 'text-[#DC2626]'
              }
            >
              {feedback.text}
            </span>
          )}
        </div>

        {/* Tactile Numeric Keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => {
                sound.playClick();
                setInputVal((v) => (v.length < 5 ? v + digit : v));
              }}
              className="py-3.5 text-lg font-mono-tabular font-bold bg-[#F7F6F2] hover:bg-[#ECEAE3] active:scale-[0.97] rounded-xl text-[#17171A] transition-all cursor-pointer"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            aria-label="Backspace"
            onClick={() => {
              sound.playClick();
              setInputVal((v) => v.slice(0, -1));
            }}
            className="py-3.5 flex items-center justify-center bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl text-[#17171A] transition-colors cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setInputVal((v) => (v.length < 5 ? v + '0' : v));
            }}
            className="py-3.5 text-lg font-mono-tabular font-bold bg-[#F7F6F2] hover:bg-[#ECEAE3] rounded-xl text-[#17171A] transition-colors cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={submitAnswer}
            className="py-3.5 text-sm font-bold bg-[#2563EB] hover:bg-[#1D4ED8] text-white rounded-xl transition-colors cursor-pointer"
          >
            Enter
          </button>
        </div>
      </div>
    </GameShell>
  );
};
