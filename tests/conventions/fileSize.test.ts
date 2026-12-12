/** No source file over MAX_FILE_LINES; the ledger lists today's exceptions and only shrinks. */
import { describe, expect, it } from 'vitest';
import { lineCount } from '../helpers/conventions/lineCount';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { ratchetFailures } from '../helpers/conventions/ratchetFailures';
import { walkFiles } from '../helpers/conventions/walkFiles';
import { MAX_FILE_LINES, SOURCE_EXTENSIONS } from './conventions.constants';

/** path -> ceiling (current line count) and why it is allowed. Expected empty. */
const FILE_SIZE_LEDGER: ReadonlyMap<string, number> = new Map();

const files = [...packageDirs('src'), ...packageDirs('scripts')].flatMap((dir) =>
    walkFiles(dir, SOURCE_EXTENSIONS),
);

describe('file size', () => {
    it(`every source file is at most ${MAX_FILE_LINES} lines`, () => {
        expect(files.length).toBeGreaterThan(0);
        const measured = new Map(files.map((file) => [file, lineCount(file)]));
        expect(ratchetFailures(measured, MAX_FILE_LINES, FILE_SIZE_LEDGER, 'lines')).toEqual([]);
    });
});
