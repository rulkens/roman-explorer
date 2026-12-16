/**
 * Flatten gradient: subtracts each filter's measured background plane, so a large-scale sky gradient goes.
 * No params: planes are fitted from the overlap strips, not authored.
 */
export type GradientStep = { kind: 'gradient' };
