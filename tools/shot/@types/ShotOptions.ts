/**
 * The settings of one screenshot, parsed from the `npm run shot` command line.
 * `width` and `height` are the viewport in CSS pixels; `dpr` is its device scale factor.
 * `timeoutMs` bounds the wait for the app to settle.
 */
export type ShotOptions = {
    /** Hash body naming the view (`ra=…&dec=…&fov=…`); empty shoots the page as it opens. */
    hash: string;
    /** Server to shoot, no trailing slash. */
    url: string;
    /** Explicit output file, or undefined for the dated default. */
    out: string | undefined;
    width: number;
    height: number;
    dpr: number;
    format: 'jpeg' | 'png';
    timeoutMs: number;
};
