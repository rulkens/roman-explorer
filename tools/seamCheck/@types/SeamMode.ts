/** One pass of the check: the stretch's softening and the fade's k (null = no fade step). */
export type SeamMode = { name: string; soften: 'fixed' | 'noise'; fade: number | null };
