/**
 * One pass of the seam check, a stretch setup every boundary must survive.
 * `soften` is the stretch's softening; `fade` the fade step's k, null for no fade step.
 */
export type SeamMode = { name: string; soften: 'fixed' | 'noise'; fade: number | null };
