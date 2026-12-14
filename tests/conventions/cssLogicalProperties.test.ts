/**
 * CSS modules use logical properties (ui-ux.md "Modern CSS"): `inset-inline-start`, `block-size`,
 * `margin-block-end`, `text-align: start`, never their physical twins, so one file never mixes the two
 * and a composed class never races one under another name (cssComposes sees `top` and
 * `inset-block-start` as different properties). A transition must name the property it animates.
 * Exempt: a line marked `/* geometry: <why> *\/`, for positions in a picture's own x/y space (an
 * SVG plot's axes run left to right whatever the writing mode). Not seen: 4-value `margin`/`padding`
 * shorthands, and `overflow-x/y` (Chrome has no `overflow-inline/block`).
 */
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssDeclarations } from '../helpers/conventions/cssDeclarations';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { walkFiles } from '../helpers/conventions/walkFiles';
import { CSS_PHYSICAL_PROPERTY, CSS_PHYSICAL_VALUES } from './conventions.constants';

const cssFiles = [...packageDirs('src'), 'tools']
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => walkFiles(dir, ['.module.css']));

function offences(file: string): string[] {
    return cssDeclarations(file)
        .filter((d) => d.geometry === null)
        .flatMap(({ prop, value, line }) => {
            const animated = /^transition(-property)?$/.test(prop)
                ? value.split(/[\s,]+/).filter((word) => CSS_PHYSICAL_PROPERTY.test(word))
                : [];
            const physical =
                CSS_PHYSICAL_PROPERTY.test(prop) || CSS_PHYSICAL_VALUES[prop]?.includes(value);
            if (physical) return [`line ${line}: ${prop}: ${value}`];
            return animated.map((word) => `line ${line}: ${prop} names ${word}`);
        });
}

describe('css logical properties', () => {
    expect(cssFiles.length).toBeGreaterThan(0);

    it('no physical box, inset or alignment property outside a geometry line', () => {
        const found = cssFiles
            .map((file) => [file, offences(file)] as const)
            .filter(([, hits]) => hits.length);
        expect(found.map(([f, hits]) => `${f}: ${hits.join('; ')}`)).toEqual([]);
    });
});
