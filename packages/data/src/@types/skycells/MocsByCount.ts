import type { Moc } from './Moc';

/**
 * The coverage map split by depth: one MOC per number of distinct filters observed.
 * Keyed by the count as a string ('1', '2', …).
 */
export type MocsByCount = { [count: string]: Moc };
