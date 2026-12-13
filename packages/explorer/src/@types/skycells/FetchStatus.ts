/**
 * Where one stream of skycell fetches stands (see FetchTarget).
 * 'tooWide' means the API refused: the area holds more skycells than its row cap.
 */
export type FetchStatus = 'idle' | 'loading' | 'ready' | 'tooWide' | 'error';
