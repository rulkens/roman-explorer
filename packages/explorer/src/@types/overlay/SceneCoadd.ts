import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/** `manifest` is null until it arrives; the WCS and chunk geometry live in it. */
export type SceneCoadd = { filter: FilterId; ref: CoaddRef; manifest: LevelManifest | null };
