import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import { selectAreaColours } from '../../../store/@global/selectors/selectAreaColours';
import { selectAreaMessageKind } from '../../../store/@global/selectors/selectAreaMessageKind';
import { selectAreaMix } from '../../../store/@global/selectors/selectAreaMix';
import { selectExportEstimate } from '../../../store/@global/selectors/selectExportEstimate';
import {
    exportCancelRequested,
    exportDismissed,
    exportRequested,
    exportRequestChanged,
} from '../../../store/export/actions';
import {
    selectExportBusy,
    selectExportJob,
    selectExportRequest,
} from '../../../store/export/selectors';
import { selectGpuMissing } from '../../../store/mosaic/selectors/selectGpuMissing';
import { selectMosaicReady } from '../../../store/mosaic/selectors/selectMosaicReady';
import { exportFiles } from '../../../store/store';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import ExportSection from '../../AreaPanel/ExportSection/ExportSection';

function ExportSectionContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const request = useAppSelector(selectExportRequest);
    const job = useAppSelector(selectExportJob);
    const busy = useAppSelector(selectExportBusy);
    const estimate = useAppSelector(selectExportEstimate);
    const mix = useAppSelector(selectAreaMix);
    const colours = useAppSelector(selectAreaColours);
    const ready = useAppSelector(selectMosaicReady);
    const kind = useAppSelector(selectAreaMessageKind);
    const gpuMissing = useAppSelector(selectGpuMissing);
    const onRequestChange = useCallback(
        (patch: Partial<ExportRequest>) => dispatch(exportRequestChanged(patch)),
        [dispatch],
    );
    const onExport = useCallback(() => dispatch(exportRequested()), [dispatch]);
    const onCancel = useCallback(() => dispatch(exportCancelRequested()), [dispatch]);
    // A result the person has read goes with the section; a job under way keeps going.
    const onClose = useCallback(() => {
        if (!busy) dispatch(exportDismissed());
    }, [dispatch, busy]);
    // A panel message or a missing GPU leaves nothing to export, unless a job is still under way.
    if (!exportFiles || ((kind || gpuMissing) && !busy)) return null;

    return (
        <ExportSection
            request={request}
            job={job}
            busy={busy}
            estimate={estimate}
            mix={mix}
            colours={colours}
            ready={ready}
            deliveries={exportFiles.deliveries}
            onRequestChange={onRequestChange}
            onExport={onExport}
            onCancel={onCancel}
            onClose={onClose}
        />
    );
}

export default memo(ExportSectionContainer);
