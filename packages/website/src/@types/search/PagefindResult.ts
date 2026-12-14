import type { PagefindPage } from './PagefindPage';

/**
 * One matching page; its details load on demand.
 */
export type PagefindResult = { data(): Promise<PagefindPage> };
