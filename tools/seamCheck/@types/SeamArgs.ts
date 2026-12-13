/**
 * The seam check launcher's command-line arguments.
 * `url` is the running explorer's origin, without a trailing slash.
 * `shots` is an optional folder for screenshots.
 */
export type SeamArgs = { url: string; shots: string | null };
