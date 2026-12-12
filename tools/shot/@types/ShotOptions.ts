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
