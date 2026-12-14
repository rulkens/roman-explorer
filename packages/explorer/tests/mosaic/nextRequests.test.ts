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
