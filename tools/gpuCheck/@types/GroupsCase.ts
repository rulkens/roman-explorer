/** One groupsCheck case: each member's value (its 2x2 texture filled with it; in a screen case each member is its
 * own group), the rgb expected (composite, or the resolve for screen) and, when given, the resolved sRGB too. */
export type GroupsCase = { name: string; values: number[]; expected: number; resolved?: number };
