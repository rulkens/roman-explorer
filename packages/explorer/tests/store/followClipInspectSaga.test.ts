import { runSaga, stdChannel } from 'redux-saga';
import { expect, test, vi } from 'vitest';
import type { ClipInspect } from '../../src/@types/overlay/histogram/ClipInspect';
import type { ClipSide } from '../../src/@types/overlay/histogram/ClipSide';
import type { MosaicOverlay } from '../../src/@types/overlay/MosaicOverlay';
import type { MosaicState } from '../../src/@types/store/slices/MosaicState';
import { clipPreviewSet, mosaicCleared } from '../../src/store/mosaic/actions';
import { MOSAIC_INITIAL_STATE } from '../../src/store/mosaic/mosaic.constants';
import { followClipInspectSaga } from '../../src/store/mosaic/mosaicSaga/followClipInspectSaga';

function follow(clipInspect: ClipInspect) {
    const channel = stdChannel();
    const setInspect = vi.fn();
    // The reducer has already run when the saga sees an action, so each step sets the hover first.
    const mosaic: MosaicState = { ...MOSAIC_INITIAL_STATE, clipInspect };
    const hover = (side: ClipSide | null) => (mosaic.clipPreview = side);
    const task = runSaga(
        {
            channel,
            getState: () => ({ mosaic }),
            context: { mosaicOverlay: { setInspect } as unknown as MosaicOverlay },
        },
        followClipInspectSaga,
    );
    return { channel, setInspect, hover, task };
}

test('followClipInspectSaga hands the overlay the hovered side alone, then the pins', () => {
    const { channel, setInspect, hover, task } = follow({ shadows: false, highlights: true });

    hover('shadows');
    channel.put(clipPreviewSet('shadows'));
    hover(null);
    channel.put(clipPreviewSet(null));

    expect(setInspect.mock.calls).toEqual([
        [{ shadows: true, highlights: false }],
        [{ shadows: false, highlights: true }],
    ]);
    task.cancel();
});

test('followClipInspectSaga re-sends the pins when a cleared selection drops the hover', () => {
    const { channel, setInspect, task } = follow({ shadows: true, highlights: false });

    channel.put(mosaicCleared());

    expect(setInspect.mock.calls).toEqual([[{ shadows: true, highlights: false }]]);
    task.cancel();
});
