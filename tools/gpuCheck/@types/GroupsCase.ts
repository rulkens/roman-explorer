/**
 * One groupsCheck case: colour-group members through a real frame, against hand values.
 * `values` is each member's value, filling its 2x2 texture.
 * In a screen case each member is its own group.
 * `expected` is the composite rgb, or the resolved sRGB for screen.
 * `resolved`, when given, is the resolved sRGB too.
 */
export type GroupsCase = { name: string; values: number[]; expected: number; resolved?: number };
