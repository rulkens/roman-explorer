import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { expect, test } from 'vitest';
import { waitingCoadds } from '../../src/store/mosaic/mosaicSaga/utils/waitingCoadds';

test('a coadd to build stops waiting once its manifest arrives; one the server builds waits', () => {
    const waiting = waitingCoadds(['a', 'b'], { a: {} as LevelManifest }, ['c']);
    expect([...waiting].sort()).toEqual(['b', 'c']);
});
