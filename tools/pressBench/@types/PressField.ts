import type { PressFrame } from './PressFrame';
import type { PressView } from './PressView';

/**
 * One NASA/STScI press release image and how the bench draws our version of it.
 * `url`, `page`, `credit`: the public JPEG, its release page and the credit line it carries; `sha256` pins the bytes.
 * `preset`: the processing recipe drawn.
 * `view`: the whole image's view, hand-set, used only when the JPEG carries no AVM; null when not yet found.
 * `frames`: what is rendered and scored; empty when the field cannot be selected (over the mosaic's skycell cap).
 */
export type PressField = {
    id: string;
    title: string;
    url: string;
    page: string;
    credit: string;
    sha256: string;
    preset: string;
    view: PressView | null;
    frames: PressFrame[];
};
