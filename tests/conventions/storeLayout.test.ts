/**
 * The store is laid out by slice (.claude/rules/store-layout.md): each `store/<slice>/` holds its
 * slice, its sagas and its selectors; `store/@global/` holds the sagas and selectors that cross
 * slices, in its `sagas/` and `selectors/` folders. Selectors are named and live in `selectors.ts`, or in `selectors/` (one per file) once a
 * slice has more than MAX_SELECTORS_PER_FILE. A slice's actions, generated or `createAction`, are
 * exported from its `actions.ts` and imported from there. tsc accepts all of these anywhere.
 */
import { existsSync, readdirSync } from 'node:fs';
import { basename, dirname } from 'node:path';
import { Node, SyntaxKind } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { walkFiles } from '../helpers/conventions/walkFiles';
import { MAX_SELECTORS_PER_FILE } from './conventions.constants';

const SRC = 'packages/explorer/src';
const STORE = `${SRC}/store/`;
/** Always split into sagas/ and selectors/, however few. */
const GLOBAL = `${STORE}@global/`;
const files = walkFiles(SRC, ['.ts', '.tsx']);
const SELECTOR_CALLEES = new Set(['useAppSelector', 'select']);
const SELECTOR_NAME = /^select[A-Z]/;

function isSelectorsFile(file: string): boolean {
    return basename(file) === 'selectors.ts' || basename(dirname(file)) === 'selectors';
}

/** Declared selectors and memoized ones (`export const selectX = createSelector(...)`). */
function exportedSelectors(file: string): string[] {
    const source = parseOnlyProject.addSourceFileAtPath(file);
    return [
        ...source.getFunctions().filter((f) => f.isExported()),
        ...source.getVariableDeclarations().filter((v) => v.isExported()),
    ]
        .map((d) => d.getName() ?? '')
        .filter((name) => SELECTOR_NAME.test(name));
}

describe('store layout', () => {
    expect(files.length).toBeGreaterThan(0);

    it('selectors are passed by name, never written inline', () => {
        const found = files.flatMap((file) =>
            parseOnlyProject
                .addSourceFileAtPath(file)
                .getDescendantsOfKind(SyntaxKind.CallExpression)
                .filter((call) => SELECTOR_CALLEES.has(call.getExpression().getText()))
                .filter((call) => !Node.isIdentifier(call.getArguments()[0]))
                .map((call) => `${file}:${call.getStartLineNumber()}`),
        );
        expect(found).toEqual([]);
    });

    it('sagas live in the store, by slice or in @global', () => {
        const found = files.filter(
            (file) =>
                parseOnlyProject
                    .addSourceFileAtPath(file)
                    .getDescendantsOfKind(SyntaxKind.FunctionDeclaration)
                    .some((f) => f.isGenerator()) && !file.startsWith(STORE),
        );
        expect(found).toEqual([]);
    });

    it("actions are exported from the slice's actions.ts and imported from there", () => {
        const found = files
            .filter((file) => basename(file) !== 'actions.ts')
            .flatMap((file) => {
                const sf = parseOnlyProject.addSourceFileAtPath(file);
                const sliceImports = sf
                    .getImportDeclarations()
                    .filter((d) => /Slice$/.test(d.getModuleSpecifierValue()))
                    .flatMap((d) => d.getNamedImports().map((n) => n.getName()))
                    .filter((name) => !name.endsWith('Slice'));
                const made = sf
                    .getDescendantsOfKind(SyntaxKind.Identifier)
                    .filter(
                        (id) =>
                            id.getText() === 'createAction' ||
                            (id.getText() === 'actions' &&
                                Node.isPropertyAccessExpression(id.getParent())),
                    );
                return [
                    ...sliceImports,
                    ...made.map((id) => `line ${id.getStartLineNumber()}`),
                ].map((o) => `${file}: ${o}`);
            });
        expect(found).toEqual([]);
    });

    it('store selectors live in selectors files', () => {
        const found = files
            .filter((file) => file.startsWith(STORE) && !isSelectorsFile(file))
            .filter((file) => exportedSelectors(file).length > 0);
        expect(found).toEqual([]);
    });

    it(`selectors.ts holds at most ${MAX_SELECTORS_PER_FILE}; a selectors/ folder more, one per file`, () => {
        const found = files.filter(isSelectorsFile).flatMap((file) => {
            const names = exportedSelectors(file);
            if (basename(file) === 'selectors.ts') {
                const clash = existsSync(`${dirname(file)}/selectors`)
                    ? ['beside a selectors/ folder']
                    : [];
                return names.length > MAX_SELECTORS_PER_FILE
                    ? [`${file}: ${names.length} selectors`, ...clash]
                    : clash.map((c) => `${file}: ${c}`);
            }
            const siblings = readdirSync(dirname(file)).length;
            return [
                ...(names.length === 1 && `${names[0]}.ts` === basename(file)
                    ? []
                    : [`${file}: not one selector named for the file`]),
                ...(siblings > MAX_SELECTORS_PER_FILE || file.startsWith(GLOBAL)
                    ? []
                    : [`${file}: only ${siblings} selectors, use selectors.ts`]),
            ];
        });
        expect(found).toEqual([]);
    });
});
