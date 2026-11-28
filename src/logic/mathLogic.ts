export type MathDifficulty = 'junior' | 'varsity' | 'master';

export interface MathQuestion {
  id: number;
  prompt: string;
  answer: number;
  explanation: string;
}

function randInt(min: number, max: number, rng: () => number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

export function generateMathQuestion(
  difficulty: MathDifficulty,
  id: number,
  rng: () => number = Math.random,
  operandScale = 1
): MathQuestion {
  const s = Math.max(1, operandScale);
  if (difficulty === 'junior') {
    const isAdd = rng() < 0.55;
    if (isAdd) {
      const a = randInt(2, Math.round(25 * s), rng);
      const b = randInt(2, Math.round(25 * s), rng);
      return {
        id,
        prompt: `${a} + ${b} = ?`,
        answer: a + b,
        explanation: `${a} + ${b} equals ${a + b}`,
      };
    }
    const b = randInt(2, Math.round(18 * s), rng);
    const ans = randInt(2, Math.round(22 * s), rng);
    const a = b + ans;
    return {
      id,
      prompt: `${a} − ${b} = ?`,
      answer: ans,
      explanation: `${a} − ${b} equals ${ans}`,
    };
  }

  if (difficulty === 'varsity') {
    const roll = rng();
    if (roll < 0.34) {
      const a = randInt(12, Math.round(65 * s), rng);
      const b = randInt(11, Math.round(55 * s), rng);
      return {
        id,
        prompt: `${a} + ${b} = ?`,
        answer: a + b,
        explanation: `${a} + ${b} equals ${a + b}`,
      };
    }
    if (roll < 0.66) {
      const b = randInt(12, Math.round(48 * s), rng);
      const ans = randInt(8, Math.round(45 * s), rng);
      const a = b + ans;
      return {
        id,
        prompt: `${a} − ${b} = ?`,
        answer: ans,
        explanation: `${a} − ${b} equals ${ans}`,
      };
    }
    const a = randInt(3, Math.round(14 * Math.sqrt(s)), rng);
    const b = randInt(3, Math.round(12 * Math.sqrt(s)), rng);
    return {
      id,
      prompt: `${a} × ${b} = ?`,
      answer: a * b,
      explanation: `${a} × ${b} equals ${a * b}`,
    };
  }

  // Master difficulty: multiplication, exact division, and missing-operand equations
  const roll = rng();
  if (roll < 0.35) {
    const divisor = randInt(3, Math.round(14 * Math.sqrt(s)), rng);
    const quotient = randInt(4, Math.round(16 * Math.sqrt(s)), rng);
    const dividend = divisor * quotient;
    return {
      id,
      prompt: `${dividend} ÷ ${divisor} = ?`,
      answer: quotient,
      explanation: `${dividend} ÷ ${divisor} equals ${quotient}`,
    };
  }
  if (roll < 0.7) {
    const a = randInt(6, Math.round(19 * Math.sqrt(s)), rng);
    const b = randInt(4, Math.round(15 * Math.sqrt(s)), rng);
    return {
      id,
      prompt: `${a} × ${b} = ?`,
      answer: a * b,
      explanation: `${a} × ${b} equals ${a * b}`,
    };
  }
  const x = randInt(7, Math.round(29 * s), rng);
  const a = randInt(11, Math.round(38 * s), rng);
  const total = a + x;
  return {
    id,
    prompt: `${a} + ? = ${total}`,
    answer: x,
    explanation: `${total} − ${a} equals ${x}`,
  };
}

export function calculateMathPoints(streak: number, difficulty: MathDifficulty): number {
  const base = difficulty === 'junior' ? 10 : difficulty === 'varsity' ? 15 : 25;
  const multiplier = Math.min(4, 1 + Math.floor(streak / 3) * 0.5);
  return Math.round(base * multiplier);
}
