/** The one function (utils) or type (@types) a file exports is named for the file: `clampDistance.ts` exports `clampDistance`. */
import { basename } from 'node:path';
import { describe, expect, it } from 'vitest';
import { exportedDeclarations } from '../helpers/conventions/exportedDeclarations';
import { isFunctionShaped } from '../helpers/conventions/isFunctionShaped';
import { typeFiles, utilsFiles } from '../helpers/conventions/utilsFunctionSweepFiles';

/** file -> why its name may differ from its export. Expected empty. */
const FILENAME_LEDGER: ReadonlyMap<string, string> = new Map();

const stem = (file: string) => basename(file).replace(/\.d\.ts$|\.ts$/, '');

function mismatch(file: string, isType: boolean): string | null {
    const entries = [...exportedDeclarations(file).entries()];
    const named = isType ? entries[0] : entries.find(([, d]) => d.some(isFunctionShaped));
    // Constants-only and ambient files have nothing to name.
    return named === undefined || named[0] === stem(file) ? null : `exports ${named[0]}`;
}

describe('filename matches export', () => {
    it('utils functions and @types types are named for their file', () => {
        const offences = [
            ...utilsFiles.map((f) => [f, mismatch(f, false)] as const),
            ...typeFiles.map((f) => [f, mismatch(f, true)] as const),
        ].filter((entry): entry is readonly [string, string] => entry[1] !== null);
        const unledgered = offences.filter(([f]) => !FILENAME_LEDGER.has(f));
        expect(unledgered.map(([f, why]) => `${f} ${why}`)).toEqual([]);
        const stale = [...FILENAME_LEDGER.keys()].filter((f) => !offences.some(([o]) => o === f));
        expect(stale).toEqual([]);
    });
});
