/**
 * Every service has its own folder in `services/`, and that folder is a module (.claude/rules/service-modules.md): one entry file at its top
 * level (plus that file's constants), every other part in a subfolder by role (`layers/`,
 * `events/`, `utils/`, ...), and code outside the module imports the entry only. tsc lets any
 * file import any other. Tests may reach inside to test a part. A service's cache is a `Cache`
 * from `createCache`, never a module-level Map of its own.
 */
import { readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { Node } from 'ts-morph';
import { describe, expect, it } from 'vitest';
import { parseOnlyProject } from '../helpers/conventions/parseOnlyProject';
import { walkFiles } from '../helpers/conventions/walkFiles';

const SRC = 'packages/explorer/src';
const SERVICES = `${SRC}/services`;

/** module folder -> why it may have a second entry. Shrink only. */
const ENTRY_LEDGER: ReadonlyMap<string, string> = new Map([
    [
        `${SERVICES}/skyAdapter`,
        'skyAdapterHolder.ts goes when sagas get the adapter through getContext',
    ],
]);

const modules = readdirSync(SERVICES)
    .map((name) => join(SERVICES, name))
    .filter((path) => statSync(path).isDirectory());

function entries(module: string): string[] {
    return readdirSync(module).filter(
        (name) => /\.tsx?$/.test(name) && !name.endsWith('.constants.ts'),
    );
}

describe('service modules', () => {
    expect(modules.length).toBeGreaterThan(0);

    it('every service has its own folder', () => {
        expect(
            readdirSync(SERVICES).filter((name) => !statSync(join(SERVICES, name)).isDirectory()),
        ).toEqual([]);
    });

    it('a module has one entry file at its top level', () => {
        const found = modules
            .filter((m) => entries(m).length > 1 && !ENTRY_LEDGER.has(m))
            .map((m) => `${m}: ${entries(m).join(', ')}`);
        expect(found).toEqual([]);
        expect([...ENTRY_LEDGER.keys()].filter((m) => entries(m).length <= 1)).toEqual([]);
    });

    it('code outside a module imports only its top level', () => {
        const found = walkFiles(SRC, ['.ts', '.tsx']).flatMap((file) =>
            parseOnlyProject
                .addSourceFileAtPath(file)
                .getImportDeclarations()
                .map((d) => d.getModuleSpecifierValue())
                .filter((spec) => spec.startsWith('.'))
                .map((spec) => resolve(dirname(file), spec))
                .flatMap((target) => {
                    const module = modules.find((m) => target.startsWith(`${resolve(m)}/`));
                    if (!module || resolve(file).startsWith(`${resolve(module)}/`)) return [];
                    return dirname(target) === resolve(module) ? [] : [`${file} -> ${target}`];
                }),
        );
        expect(found).toEqual([]);
    });

    it('module-level caches are built with createCache', () => {
        const found = walkFiles(SERVICES, ['.ts'])
            .filter((file) => !file.startsWith(`${SERVICES}/cache/`))
            .flatMap((file) =>
                parseOnlyProject
                    .addSourceFileAtPath(file)
                    .getVariableDeclarations()
                    .filter((d) => {
                        const init = d.getInitializer();
                        return (
                            Node.isNewExpression(init) && init.getExpression().getText() === 'Map'
                        );
                    })
                    .map((d) => `${file}: ${d.getName()}`),
            );
        expect(found).toEqual([]);
    });
});
