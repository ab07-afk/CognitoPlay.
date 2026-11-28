import React from 'react';
import { Check, Sparkles } from 'lucide-react';
import { MemorySymbolSvg } from './GameArtwork';
import {
  buildMemoryAnswerKey,
  buildSpellBeeAnswerKey,
  buildWordleAnswerKey,
  createMathSampleSet,
  type MathHistoryEntry,
} from '../logic/answerKeyLogic';
import type { MathDifficulty, MathQuestion } from '../logic/mathLogic';
import type { MemoryCard, MemoryGridPreset } from '../logic/memoryLogic';
import type { SpellBeePuzzle } from '../logic/spellBeeLogic';
import type { WordleTarget } from '../logic/wordleLogic';

export const MemoryAnswerKeyView: React.FC<{
  level: number;
  preset: MemoryGridPreset;
  cards: MemoryCard[];
}> = ({ level, preset, cards }) => {
  const key = buildMemoryAnswerKey(cards, preset);
  const matchedCount = key.pairs.filter((p) => p.matched).length;

  return (
    <div className="space-y-4">
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex items-center justify-between text-xs">
        <span className="font-semibold text-[#17171A]">
          Level {level} · {preset.toUpperCase()} Board Map
        </span>
        <span className="font-mono-tabular font-semibold text-[#2563EB]">
          {matchedCount}/{key.pairs.length} pairs matched
        </span>
      </div>

      {/* Visual Revealed Board Grid */}
      <div>
        <div className="text-xs font-bold text-[#17171A] mb-2">Card Locations</div>
        <div
          className={`grid gap-1.5 ${
            key.columns === 6 ? 'grid-cols-3 sm:grid-cols-6' : 'grid-cols-4'
          }`}
        >
          {key.cells.map((cell) => (
            <div
              key={cell.card.uid}
              className={`rounded-lg border p-1.5 flex flex-col items-center text-center ${
                cell.card.matched
                  ? 'bg-emerald-50 border-emerald-400'
                  : 'bg-white border-[#E4E2DC]'
              }`}
            >
              <div className="w-full flex items-center justify-between text-[10px] font-mono-tabular text-[#5F5E5B] mb-0.5">
                <span>#{cell.numberLabel}</span>
                <span>{cell.positionLabel}</span>
              </div>
              <MemorySymbolSvg
                symbolKey={cell.card.symbolKey}
                color={cell.card.color}
                className="w-6 h-6"
              />
              <span className="mt-0.5 text-[10px] font-semibold text-[#17171A] truncate max-w-full">
                {cell.card.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Matching Pairs Lookup Table */}
      <div>
        <div className="text-xs font-bold text-[#17171A] mb-2">Matching Pairs</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
          {key.pairs.map((pair) => (
            <div
              key={pair.symbolKey}
              className={`flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs ${
                pair.matched
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-[#F7F6F2] border-[#E4E2DC] text-[#17171A]'
              }`}
            >
              <span className="font-semibold truncate">{pair.label}</span>
              <span className="font-mono-tabular text-[11px] font-bold shrink-0">
                #{pair.firstIndex} ↔ #{pair.secondIndex}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const MathAnswerKeyView: React.FC<{
  level: number;
  difficulty: MathDifficulty;
  operandScale: number;
  currentQuestion: MathQuestion;
  history: MathHistoryEntry[];
  roundFinished: boolean;
}> = ({ level, difficulty, operandScale, currentQuestion, history, roundFinished }) => {
  const samples = createMathSampleSet(difficulty, operandScale, level);

  return (
    <div className="space-y-4">
      {!roundFinished && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3.5">
          <div className="text-[11px] font-bold uppercase tracking-wide text-[#2563EB] mb-1">
            Current Equation Answer
          </div>
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <span className="font-mono-tabular text-lg font-extrabold text-[#17171A]">
              {currentQuestion.prompt}
            </span>
            <span className="px-3 py-1 rounded-lg bg-[#2563EB] text-white font-mono-tabular text-base font-extrabold">
              = {currentQuestion.answer}
            </span>
          </div>
          <p className="mt-1.5 text-xs text-[#3F3F46]">{currentQuestion.explanation}</p>
        </div>
      )}

      {history.length > 0 ? (
        <div>
          <div className="flex items-center justify-between text-xs font-bold text-[#17171A] mb-2">
            <span>Round Equations & Answers ({history.length})</span>
            <span className="font-mono-tabular text-[#5F5E5B]">
              {history.filter((h) => h.correct).length}/{history.length} correct
            </span>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto pr-0.5">
            {history.map((entry, idx) => (
              <div
                key={`${entry.id}-${idx}`}
                className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                  entry.correct
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-rose-50 border-rose-200'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono-tabular font-bold text-[#17171A]">
                    {entry.prompt}
                  </div>
                  <div className="text-[11px] text-[#5F5E5B]">{entry.explanation}</div>
                </div>
                <div className="text-right shrink-0 font-mono-tabular">
                  <div className="font-extrabold text-[#17171A]">Ans: {entry.answer}</div>
                  {!entry.correct && (
                    <div className="text-[11px] text-[#DC2626]">
                      You: {entry.userAnswer}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <div className="text-xs font-bold text-[#17171A] mb-2">
            Level {level} ({difficulty}) Practice Examples
          </div>
          <div className="space-y-1.5">
            {samples.map((q) => (
              <div
                key={q.id}
                className="rounded-lg border border-[#E4E2DC] bg-[#F7F6F2] px-3 py-2 text-xs flex items-center justify-between gap-2"
              >
                <div>
                  <div className="font-mono-tabular font-bold text-[#17171A]">
                    {q.prompt}
                  </div>
                  <div className="text-[11px] text-[#5F5E5B]">{q.explanation}</div>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-white border border-[#E4E2DC] font-mono-tabular font-bold text-[#2563EB] shrink-0">
                  {q.answer}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export const SpellBeeAnswerKeyView: React.FC<{
  level: number;
  puzzle: SpellBeePuzzle;
  foundWords: string[];
}> = ({ level, puzzle, foundWords }) => {
  const key = buildSpellBeeAnswerKey(puzzle, foundWords);

  return (
    <div className="space-y-3.5">
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3 flex items-center justify-between gap-2 flex-wrap text-xs">
        <div>
          <span className="font-bold text-[#17171A]">
            Lv {level} · {key.title}
          </span>
          <span className="text-[#5F5E5B] ml-2">Center: {key.center}</span>
        </div>
        <span className="font-mono-tabular font-bold text-[#D97706]">
          {key.foundCount}/{key.totalWords} words · {key.maxScore} max pts
        </span>
      </div>

      <div className="flex items-center gap-3 text-[11px] text-[#5F5E5B]">
        <span className="inline-flex items-center gap-1 font-semibold text-amber-800">
          <Sparkles className="w-3.5 h-3.5 text-amber-600" />
          Pangram (+7 bonus)
        </span>
        <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
          <Check className="w-3.5 h-3.5" />
          Already found
        </span>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-72 overflow-y-auto pr-0.5">
        {key.entries.map((entry) => (
          <div
            key={entry.word}
            className={`px-2.5 py-2 rounded-lg border text-xs flex items-center justify-between gap-1.5 ${
              entry.isPangram
                ? 'bg-amber-50 border-amber-400 text-amber-950'
                : entry.found
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-950'
                  : 'bg-[#F7F6F2] border-[#E4E2DC] text-[#17171A]'
            }`}
          >
            <span className="font-mono-tabular font-bold tracking-wide truncate inline-flex items-center gap-1">
              {entry.isPangram && <Sparkles className="w-3 h-3 text-amber-600 shrink-0" />}
              {entry.word}
            </span>
            <span className="text-[10px] font-mono-tabular text-[#5F5E5B] shrink-0 inline-flex items-center gap-0.5">
              {entry.found && <Check className="w-3 h-3 text-emerald-600" />}
              +{entry.points}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export const WordleAnswerKeyView: React.FC<{
  level: number;
  target: WordleTarget;
  attemptsCount: number;
}> = ({ level, target, attemptsCount }) => {
  const key = buildWordleAnswerKey(target);

  return (
    <div className="space-y-4">
      <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-4 text-center">
        <div className="text-[11px] font-bold uppercase tracking-wide text-[#5F5E5B] mb-2.5">
          Level {level} Secret Word
        </div>
        <div className="flex items-center justify-center gap-2 mb-3">
          {key.letters.map((ch, idx) => (
            <div
              key={`${ch}-${idx}`}
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg bg-[#15803D] border-2 border-[#15803D] text-white font-display text-xl sm:text-2xl font-extrabold flex items-center justify-center"
            >
              {ch}
            </div>
          ))}
        </div>
        <p className="text-xs sm:text-sm font-medium text-[#17171A]">
          <strong>Definition Clue:</strong> {key.clue}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
          <div className="text-[#5F5E5B] mb-0.5">Unique Letters</div>
          <div className="font-mono-tabular font-bold text-[#17171A]">
            {key.uniqueCount} of 5
          </div>
        </div>
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
          <div className="text-[#5F5E5B] mb-0.5">Vowels</div>
          <div className="font-mono-tabular font-bold text-[#17171A]">
            {key.vowels.length > 0 ? key.vowels.join(', ') : 'None'}
          </div>
        </div>
        <div className="bg-[#F7F6F2] border border-[#E4E2DC] rounded-xl p-3">
          <div className="text-[#5F5E5B] mb-0.5">Repeated Letters</div>
          <div className="font-mono-tabular font-bold text-[#17171A]">
            {key.repeatedLetters.length > 0 ? key.repeatedLetters.join(', ') : 'None'}
          </div>
        </div>
      </div>

      <p className="text-[11px] text-[#5F5E5B] text-center">
        Current guesses used: <strong className="font-mono-tabular">{attemptsCount}/6</strong>
      </p>
    </div>
  );
};
