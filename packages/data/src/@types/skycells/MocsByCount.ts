import type { Moc } from './Moc';

/** One MOC per filter count, keyed by the count as a string. */
export type MocsByCount = { [count: string]: Moc };
