import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { PressView } from './PressView';

/**
 * A press JPEG's sky placement, from its AVM tags.
 * `view` is centred on the image; `size` is the JPEG's [width, height] in px.
 */
export type AvmView = { view: PressView; size: Vec2 };
