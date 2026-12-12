import { expect, test } from 'vitest';
import { parseShotArgs } from '../../tools/shot/parseShotArgs';

test('no arguments shoot the default server whole-sky at the defaults', () => {
    expect(parseShotArgs([])).toMatchObject({
        hash: '',
        url: 'http://localhost:5173',
        width: 1728,
        height: 1000,
        dpr: 2,
        format: 'jpeg',
    });
});

test('a view link, with or without #, and the flags', () => {
    const options = parseShotArgs([
        '#ra=141.18&dec=26.75&fov=0.5',
        '--url',
        'http://localhost:5176/',
        '--size',
        '800x600',
        '--dpr',
        '1',
        '--png',
    ]);
    expect(options).toMatchObject({
        hash: 'ra=141.18&dec=26.75&fov=0.5',
        url: 'http://localhost:5176',
        width: 800,
        height: 600,
        dpr: 1,
        format: 'png',
    });
});

test('a .png --out implies PNG; --png with another extension is refused', () => {
    expect(parseShotArgs(['--out', 'a.png']).format).toBe('png');
    expect(() => parseShotArgs(['--png', '--out', 'a.jpg'])).toThrow(/conflicts/);
});

test.each([
    [['--nope']],
    [['--out']],
    [['--size', '10']],
    [['--dpr', '0']],
    [['ra=1&dec=2']],
    [['--url', 'http://x/#a']],
    [['ra=1&dec=2&fov=1', 'ra=1&dec=2&fov=2']],
])('bad arguments %j throw', (argv) => {
    expect(() => parseShotArgs(argv)).toThrow();
});
