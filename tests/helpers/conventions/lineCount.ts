import { readFileSync } from 'node:fs';

/** Lines in a file, not counting the empty string after a final newline. */
export function lineCount(file: string): number {
    const text = readFileSync(file, 'utf8');
    return text === '' ? 0 : text.replace(/\n$/, '').split('\n').length;
}
