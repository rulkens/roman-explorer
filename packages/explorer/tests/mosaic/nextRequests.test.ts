import { BUILD_LIMIT } from '@roman-explorer/data/devServer/levels.constants';
import { expect, test } from 'vitest';
import type { LevelRequest } from '../../src/@types/levels/LevelRequest';
import { nextRequests } from '../../src/store/mosaic/mosaicSaga/utils/nextRequests';
import { requestId } from '../../src/store/mosaic/mosaicSaga/utils/requestId';
import { MANIFESTS_IN_FLIGHT } from '../../src/store/mosaic/mosaicSaga/utils/nextRequests.constants';

const manifest = (fileSetName: string): LevelRequest => ({
    kind: 'manifest',
    coadd: { program: 1, fileSetName },
});
const names = (requests: LevelRequest[]) => requests.map(({ coadd }) => coadd.fileSetName);
const cold = Array.from({ length: 6 }, (_, i) => `cold${i}`);
const cached = Array.from({ length: 4 }, (_, i) => `cached${i}`);

test('manifests to build fill a lane of BUILD_LIMIT, nearest first, beside the cached ones', () => {
    const wants = [...cold, ...cached].map(manifest);
    const started = names(nextRequests(wants, new Map(), new Set(cold)));
    expect(started).toEqual([
        ...cold.slice(0, BUILD_LIMIT),
        ...cached.slice(0, MANIFESTS_IN_FLIGHT),
    ]);
});

test('a build waiting out its 202s holds its slot in the build lane, not in the cached one', () => {
    const wants = [...cold, ...cached].map(manifest);
    const inFlight = new Map(wants.slice(0, BUILD_LIMIT).map((request) => [requestId(request), 0]));
    const started = names(nextRequests(wants, inFlight, new Set(cold)));
    expect(started).toEqual(cached.slice(0, MANIFESTS_IN_FLIGHT));
});

const chunk = (fileSetName: string, cx: number): LevelRequest => ({
    kind: 'chunk',
    coadd: { program: 1, fileSetName },
    key: { fileSetName, level: 0, cx, cy: 0 },
});

test('a coadd waiting on a build holds one slot of the build lane, so its polls leave the chunk lane to others', () => {
    const waiting = cold.slice(0, BUILD_LIMIT + 1);
    const wants = [
        ...waiting.flatMap((name) => [chunk(name, 0), chunk(name, 1)]),
        chunk('ready', 0),
    ];
    const started = nextRequests(wants, new Map(), new Set(waiting));
    expect(started.map(requestId)).toEqual([
        ...waiting.slice(0, BUILD_LIMIT).map((name) => requestId(chunk(name, 0))),
        requestId(chunk('ready', 0)),
    ]);
});

test('a waiting coadd with a poll in flight starts none of its other requests', () => {
    const wants = [chunk('cold0', 0), chunk('cold0', 1)];
    const inFlight = new Map([[requestId(wants[1]), 0]]);
    expect(nextRequests(wants, inFlight, new Set(['cold0']))).toEqual([]);
});
