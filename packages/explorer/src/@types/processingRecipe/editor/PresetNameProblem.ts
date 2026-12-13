/**
 * Why a typed name cannot name a new saved preset.
 * `empty`: nothing but spaces; `taken`: a preset already has it, so the picker would list two alike.
 */
export type PresetNameProblem = 'empty' | 'taken';
