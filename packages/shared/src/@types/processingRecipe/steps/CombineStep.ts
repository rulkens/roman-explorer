/**
 * ProcessingRecipe step that merges the colour groups into one image.
 * 'lupton' stretches the groups' summed intensity once and scales every channel alike, keeping hue.
 * 'add' stretches each group and sums them; 'screen' stretches each and blends 1 − Π(1 − x).
 */
export type CombineStep = { kind: 'combine'; mode: 'lupton' | 'add' | 'screen' };
