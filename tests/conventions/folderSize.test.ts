/** No source or test folder over MAX_FOLDER_ENTRIES entries; the ledger lists today's exceptions and only shrinks. */
import { readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allDirs } from '../helpers/conventions/allDirs';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { sourceRoots } from '../helpers/conventions/sourceRoots';
import { ratchetFailures } from '../helpers/conventions/ratchetFailures';
import { MAX_FOLDER_ENTRIES } from './conventions.constants';

/** path -> ceiling (current entry count). Expected empty. */
const FOLDER_SIZE_LEDGER: ReadonlyMap<string, number> = new Map();

const dirs = [...sourceRoots, ...packageDirs('tests')].flatMap(allDirs);

describe('folder size', () => {
    it(`every folder holds at most ${MAX_FOLDER_ENTRIES} entries`, () => {
        expect(dirs.length).toBeGreaterThan(0);
        const measured = new Map(dirs.map((dir) => [dir, readdirSync(dir).length]));
        expect(
            ratchetFailures(measured, MAX_FOLDER_ENTRIES, FOLDER_SIZE_LEDGER, 'entries'),
        ).toEqual([]);
    });
});
