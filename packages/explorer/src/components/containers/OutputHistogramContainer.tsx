import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import type { ClipSide } from '../../@types/overlay/histogram/ClipSide';
import { useAppDispatch, useAppSelector } from '../../store/@global/hooks';
import { clipInspectSet, clipPreviewSet } from '../../store/mosaic/actions';
import { selectClipInspect } from '../../store/mosaic/selectors/selectClipInspect';
import { selectMosaicDrawing } from '../../store/mosaic/selectors/selectMosaicDrawing';
import { selectOutputHistogram } from '../../store/mosaic/selectors/selectOutputHistogram';
import OutputHistogram from '../viewTools/OutputHistogram/OutputHistogram';

function OutputHistogramContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const drawing = useAppSelector(selectMosaicDrawing);
    const histogram = useAppSelector(selectOutputHistogram);
    const clipInspect = useAppSelector(selectClipInspect);
    const onToggleClip = useCallback(
        (side: ClipSide) =>
            dispatch(clipInspectSet({ ...clipInspect, [side]: !clipInspect[side] })),
        [dispatch, clipInspect],
    );
    const onPreviewClip = useCallback(
        (side: ClipSide | null) => dispatch(clipPreviewSet(side)),
        [dispatch],
    );
    if (!drawing || !histogram) return null;
    return (
        <OutputHistogram
            histogram={histogram}
            clipInspect={clipInspect}
            onToggleClip={onToggleClip}
            onPreviewClip={onPreviewClip}
        />
    );
}

export default memo(OutputHistogramContainer);
