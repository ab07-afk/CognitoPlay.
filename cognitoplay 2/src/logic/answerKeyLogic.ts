import { generateMathQuestion, type MathDifficulty, type MathQuestion } from './mathLogic';
import type { MemoryCard, MemoryGridPreset } from './memoryLogic';
import {
  getSpellBeeMaxScore,
  isPangram,
  scoreSpellBeeWord,
  type SpellBeePuzzle,
} from './spellBeeLogic';
import type { WordleTarget } from './wordleLogic';

export interface MemoryKeyCell {
  index: number;
  numberLabel: number;
  row: number;
  col: number;
  positionLabel: string;
  card: MemoryCard;
}

export interface MemoryKeyPair {
  symbolKey: string;
  label: string;
  color: string;
  matched: boolean;
  firstIndex: number;
  secondIndex: number;
  firstPos: string;
  secondPos: string;
}

export interface MemoryAnswerKey {
  columns: number;
  cells: MemoryKeyCell[];
  pairs: MemoryKeyPair[];
}

export function buildMemoryAnswerKey(
  cards: MemoryCard[],
  preset: MemoryGridPreset
): MemoryAnswerKey {
  const columns = preset === '6x4' ? 6 : 4;
  const cells: MemoryKeyCell[] = cards.map((card, index) => {
    const row = Math.floor(index / columns) + 1;
    const col = (index % columns) + 1;
    return {
      index,
      numberLabel: index + 1,
      row,
      col,
      positionLabel: `R${row}·C${col}`,
      card,
    };
  });

  const bySymbol = new Map<string, MemoryKeyCell[]>();
  for (const cell of cells) {
    const list = bySymbol.get(cell.card.symbolKey) ?? [];
    list.push(cell);
    bySymbol.set(cell.card.symbolKey, list);
  }

  const pairs: MemoryKeyPair[] = [];
  for (const [symbolKey, group] of bySymbol.entries()) {
    if (group.length < 2) continue;
    const [a, b] = group;
    pairs.push({
      symbolKey,
      label: a.card.label,
      color: a.card.color,
      matched: a.card.matched && b.card.matched,
      firstIndex: a.numberLabel,
      secondIndex: b.numberLabel,
      firstPos: a.positionLabel,
      secondPos: b.positionLabel,
    });
  }

  return { columns, cells, pairs };
}

export interface MathHistoryEntry {
  id: number;
  prompt: string;
  answer: number;
  userAnswer: number;
  correct: boolean;
  explanation: string;
}

export function createMathSampleSet(
  difficulty: MathDifficulty,
  operandScale: number,
  level: number
): MathQuestion[] {
  const samples: MathQuestion[] = [];
  for (let i = 0; i < 4; i++) {
    let step = 0;
    const rng = () => {
      step += 1;
      const raw = Math.sin((level * 37 + i * 19 + step * 13) * 12.9898) * 43758.5453;
      return raw - Math.floor(raw);
    };
    samples.push(generateMathQuestion(difficulty, i + 1, rng, operandScale));
  }
  return samples;
}

export interface SpellBeeAnswerEntry {
  word: string;
  points: number;
  isPangram: boolean;
  found: boolean;
}

export interface SpellBeeAnswerKey {
  title: string;
  center: string;
  totalWords: number;
  foundCount: number;
  maxScore: number;
  pangramCount: number;
  entries: SpellBeeAnswerEntry[];
}

export function buildSpellBeeAnswerKey(
  puzzle: SpellBeePuzzle,
  foundWords: string[]
): SpellBeeAnswerKey {
  const foundSet = new Set(foundWords.map((w) => w.toUpperCase()));
  const entries: SpellBeeAnswerEntry[] = puzzle.words
    .map((word) => ({
      word,
      points: scoreSpellBeeWord(word, puzzle),
      isPangram: isPangram(word, puzzle),
      found: foundSet.has(word.toUpperCase()),
    }))
    .sort((a, b) => {
      if (a.isPangram !== b.isPangram) return a.isPangram ? -1 : 1;
      if (a.word.length !== b.word.length) return a.word.length - b.word.length;
      return a.word.localeCompare(b.word);
    });

  return {
    title: puzzle.title,
    center: puzzle.center,
    totalWords: entries.length,
    foundCount: entries.filter((e) => e.found).length,
    maxScore: getSpellBeeMaxScore(puzzle),
    pangramCount: entries.filter((e) => e.isPangram).length,
    entries,
  };
}

export interface WordleAnswerKey {
  word: string;
  clue: string;
  letters: string[];
  uniqueCount: number;
  repeatedLetters: string[];
  vowels: string[];
}

const VOWEL_SET = new Set(['A', 'E', 'I', 'O', 'U']);

export function buildWordleAnswerKey(target: WordleTarget): WordleAnswerKey {
  const word = target.word.toUpperCase();
  const letters = word.split('');
  const counts: Record<string, number> = {};
  for (const ch of letters) {
    counts[ch] = (counts[ch] || 0) + 1;
  }
  const repeatedLetters = Object.keys(counts).filter((ch) => counts[ch] > 1);
  const vowels = Array.from(new Set(letters.filter((ch) => VOWEL_SET.has(ch))));

  return {
    word,
    clue: target.clue,
    letters,
    uniqueCount: Object.keys(counts).length,
    repeatedLetters,
    vowels,
  };
}
