import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ExportEstimate } from '../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportJobState } from '../../../@types/mosaic/export/ExportJobState';
import type { ExportFormat } from '../../../@types/mosaic/export/ExportFormat';
import type { ExportDelivery } from '../../../@types/mosaic/export/files/ExportDelivery';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import { exportSummary } from '../../../utils/mosaic/export/view/exportSummary';
import ExportForm from './ExportForm/ExportForm';
import ExportJob from './ExportJob/ExportJob';
import { EXPORT_TITLE, KEY_HINT, NOT_READY_TEXT } from './ExportSection.constants';
import styles from './ExportSection.module.css';
import { focusFirst } from './utils/focusFirst';

/**
 * Props of the export disclosure docked in the area panel: the person's choices, the frozen job and what exporting
 * the selection would write (null where it could not start). `busy` is a job opening or running. `onClose` fires as
 * the section closes, so a result the person has read can be put away. `deliveries` is how each format would arrive.
 */
export type ExportSectionProps = {
    readonly request: ExportRequest;
    readonly job: ExportJobState;
    readonly busy: boolean;
    readonly estimate: ExportEstimate | null;
    readonly mix: MixLayer[];
    readonly colours: Record<FilterId, Vec3>;
    readonly ready: boolean;
    readonly deliveries: Record<ExportFormat, ExportDelivery>;
    readonly onRequestChange: (patch: Partial<ExportRequest>) => void;
    readonly onExport: () => void;
    readonly onCancel: () => void;
    readonly onClose: () => void;
};

function ExportSection(props: ExportSectionProps): ReactNode {
    const { request, job, busy, estimate, mix, colours, ready, deliveries } = props;
    const { onRequestChange, onExport, onCancel, onClose } = props;
    const [open, setOpen] = useState(false);
    const toggle = useRef<HTMLButtonElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const bodyId = useId();
    const wasBusy = useRef(false);

    // The control that held focus (Export, Cancel) goes when the job starts or ends: focus follows into the body.
    useEffect(() => {
        if (open) focusFirst(body.current);
    }, [open]);
    useEffect(() => {
        if (open && wasBusy.current && !busy) focusFirst(body.current);
        wasBusy.current = busy;
    }, [open, busy]);

    function setOpenTo(next: boolean) {
        setOpen(next);
        if (!next) onClose();
    }

    function onKeyDown(event: KeyboardEvent) {
        if (event.key !== 'Escape' || event.repeat || !open) return;
        // The window's Esc clears the selection: this Esc only closes the section.
        event.stopPropagation();
        setOpenTo(false);
        toggle.current?.focus();
    }

    return (
        <section className={styles.root} data-open={open || undefined} onKeyDown={onKeyDown}>
            <button
                ref={toggle}
                type="button"
                className={styles.toggle}
                aria-expanded={open}
                aria-controls={bodyId}
                onClick={() => setOpenTo(!open)}
            >
                <span className={styles.chevron} aria-hidden="true">
                    ▸
                </span>
                <span className={styles.title}>{EXPORT_TITLE}</span>
                <span className={styles.summary}>{exportSummary(request, job, estimate)}</span>
                {open && <kbd className={styles.key}>{KEY_HINT}</kbd>}
            </button>
            {open && (
                <div ref={body} id={bodyId} className={styles.body}>
                    {estimate && (
                        <ExportForm
                            request={request}
                            estimate={estimate}
                            mix={mix}
                            colours={colours}
                            busy={busy}
                            ready={ready}
                            deliveries={deliveries}
                            onRequestChange={onRequestChange}
                            onExport={onExport}
                        />
                    )}
                    <ExportJob job={job} onCancel={onCancel} />
                    {!ready && (
                        <p className={styles.note} role="status">
                            {NOT_READY_TEXT}
                        </p>
                    )}
                </div>
            )}
        </section>
    );
}

export default ExportSection;
