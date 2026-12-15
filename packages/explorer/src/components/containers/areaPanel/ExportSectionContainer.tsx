import { memo, useCallback } from 'react';
import type { ReactNode } from 'react';
import { useAppDispatch, useAppSelector } from '../../../store/@global/hooks';
import { selectAreaMessageKind } from '../../../store/@global/selectors/selectAreaMessageKind';
import { selectExportEstimate } from '../../../store/@global/selectors/selectExportEstimate';
import {
    exportCancelRequested,
    exportDismissed,
    exportRequested,
    exportRequestChanged,
} from '../../../store/export/actions';
import { EXPORT_SUPPORTED } from '../../../store/export/export.constants';
import { selectExportJob, selectExportRequest } from '../../../store/export/selectors';
import { selectGpuMissing } from '../../../store/mosaic/selectors/selectGpuMissing';
import { selectMosaicReady } from '../../../store/mosaic/selectors/selectMosaicReady';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import ExportSection from '../../AreaPanel/ExportSection/ExportSection';

function ExportSectionContainer(): ReactNode {
    const dispatch = useAppDispatch();
    const request = useAppSelector(selectExportRequest);
    const job = useAppSelector(selectExportJob);
    const estimate = useAppSelector(selectExportEstimate);
    const ready = useAppSelector(selectMosaicReady);
    const kind = useAppSelector(selectAreaMessageKind);
    const gpuMissing = useAppSelector(selectGpuMissing);
    const onRequestChange = useCallback(
        (patch: Partial<ExportRequest>) => dispatch(exportRequestChanged(patch)),
        [dispatch],
    );
    const onExport = useCallback(() => dispatch(exportRequested()), [dispatch]);
    const onCancel = useCallback(() => dispatch(exportCancelRequested()), [dispatch]);
    // A result the person has read goes with the section; a running job keeps going.
    const onClose = useCallback(() => {
        if (job.kind !== 'running') dispatch(exportDismissed());
    }, [dispatch, job.kind]);
    // A panel message or a missing GPU leaves nothing to export, unless a job is still running.
    if (!EXPORT_SUPPORTED || ((kind || gpuMissing) && job.kind !== 'running')) return null;

    return (
        <ExportSection
            request={request}
            job={job}
            estimate={estimate}
            ready={ready}
            onRequestChange={onRequestChange}
            onExport={onExport}
            onCancel={onCancel}
            onClose={onClose}
        />
    );
}

export default memo(ExportSectionContainer);
