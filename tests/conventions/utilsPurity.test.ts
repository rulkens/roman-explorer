/**
 * `utils/` files are pure: no reach into I/O, state or UI folders, no browser or clock
 * globals, no module-level `let`. The ledger (file -> reason) lists today's exceptions and only shrinks.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SyntaxKind } from 'ts-morph';
import { ledgerFailures } from '../helpers/conventions/ledgerFailures';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { utilsFiles } from '../helpers/conventions/utilsFunctionSweepFiles';
import {
    UTILS_FORBIDDEN_FOLDERS,
    UTILS_FORBIDDEN_PACKAGES,
    UTILS_FORBIDDEN_TOKENS,
} from './conventions.constants';

/** file -> why it may stay impure. Expected empty. */
const UTILS_PURITY_LEDGER: ReadonlyMap<string, string> = new Map();

const stripComments = (code: string) =>
    code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

function importProblem(specifier: string): string | null {
    if (specifier.startsWith('.') && !specifier.includes('/@types/')) {
        const folder = specifier.split('/').find((part) => UTILS_FORBIDDEN_FOLDERS.includes(part));
        return folder ? `imports from ${folder}/ (${specifier})` : null;
    }
    if (specifier.startsWith('.')) return null; // a type from @types/ is a declaration, whatever folder it is named for
    const pkg = UTILS_FORBIDDEN_PACKAGES.find(
        (p) => specifier === p || specifier.startsWith(`${p}/`),
    );
    return pkg ? `imports ${specifier}` : null;
}

function problems(file: string): string[] {
    const source = parseOnlyProject.addSourceFileAtPath(file);
    const found: string[] = [];
    for (const declaration of source.getImportDeclarations()) {
        const problem = importProblem(declaration.getModuleSpecifierValue());
        if (problem) found.push(problem);
    }
    const code = stripComments(readFileSync(file, 'utf8'));
    for (const token of UTILS_FORBIDDEN_TOKENS)
        if (token.test(code)) found.push(`uses ${token.source}`);
    for (const statement of source.getVariableStatements())
        if (statement.getDeclarationKind() === 'let') found.push('module-level let');
    return found;
}

describe('utils purity', () => {
    it('every utils file is pure', () => {
        expect(utilsFiles.length).toBeGreaterThan(0);
        const offences = new Map(
            utilsFiles
                .map((file) => [file, problems(file)] as const)
                .filter(([, p]) => p.length > 0),
        );
        expect(ledgerFailures(offences, utilsFiles, UTILS_PURITY_LEDGER)).toEqual([]);
    });
});
