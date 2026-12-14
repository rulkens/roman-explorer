import { decimalsForStep } from '@roman-explorer/shared/utils/math/decimalsForStep';

/** A trim's offset from its neutral, signed ("+0.25", "−0.50", "0.00"), in the step's decimals; a true minus sign. */
export function formatTrim(value: number, neutral: number, step: number): string {
    const offset = value - neutral;
    const digits = Math.abs(offset).toFixed(decimalsForStep(step));
    if (Number(digits) === 0) return digits;
    return `${offset > 0 ? '+' : '−'}${digits}`;
}
