/**
 * No raw px in a CSS module (ui-ux.md "Layout, type and colour"): spacing, type and radii come from
 * tokens.css. Allowed: 1px anywhere (below the scale: hairlines, a rim, the visually-hidden clip);
 * 2px in a border, outline or box-shadow (a stroke; anywhere else it is `--space-1`); and any length
 * on a line marked `/* geometry: <why> *\/`, a picture's size, a hit target or an overlap. A marked
 * length on the spacing scale still fails: the marker is for lengths the scale cannot give, so it
 * cannot launder a gap. Media-query breakpoints are preludes, not declarations, and are not seen.
 */
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { cssDeclarations } from '../helpers/conventions/cssDeclarations';
import { packageDirs } from '../helpers/conventions/packageDirs';
import { walkFiles } from '../helpers/conventions/walkFiles';
import { CSS_HAIRLINE_PROPERTY } from './conventions.constants';

const cssFiles = [...packageDirs('src'), 'tools']
    .filter((dir) => existsSync(dir))
    .flatMap((dir) => walkFiles(dir, ['.module.css']));

/** px -> its spacing token, read from tokens.css so the two cannot drift. */
const scale = new Map(
    [
        ...readFileSync('packages/shared/src/styles/tokens.css', 'utf8').matchAll(
            /(--space-\d+):\s*(\d+)px/g,
        ),
    ].map(([, name, px]) => [Number(px), name!]),
);

function offences(file: string): string[] {
    return cssDeclarations(file).flatMap(({ prop, value, line, geometry }) =>
        [...value.matchAll(/(-?\d*\.?\d+)px\b/g)].flatMap(([length, n]) => {
            const px = Math.abs(Number(n));
            if (px <= 1 || (px === 2 && CSS_HAIRLINE_PROPERTY.test(prop))) return [];
            if (geometry === null)
                return [`line ${line}: ${prop}: ${length} (a token, or mark it geometry)`];
            const token = scale.get(px);
            return token
                ? [`line ${line}: ${prop}: ${length} is on the scale, use var(${token})`]
                : [];
        }),
    );
}

describe('css raw px', () => {
    expect(cssFiles.length).toBeGreaterThan(0);
    expect(scale.size).toBeGreaterThan(0);

    it('px only as a hairline or a marked, off-scale geometry length', () => {
        const found = cssFiles
            .map((file) => [file, offences(file)] as const)
            .filter(([, hits]) => hits.length);
        expect(found.map(([f, hits]) => `${f}: ${hits.join('; ')}`)).toEqual([]);
    });
});
