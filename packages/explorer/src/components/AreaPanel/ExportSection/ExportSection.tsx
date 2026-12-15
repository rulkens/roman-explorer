import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import cx from 'classnames';
import type { ExportEstimate } from '../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportJobState } from '../../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import { exportBand } from '../../../utils/mosaic/export/view/exportBand';
import { exportSummary } from '../../../utils/mosaic/export/view/exportSummary';
import ExportForm from './ExportForm/ExportForm';
import ExportJob from './ExportJob/ExportJob';
import { EXPORT_TITLE, KEY_HINT, NOT_READY_TEXT } from './ExportSection.constants';
import styles from './ExportSection.module.css';
import { focusFirst } from './utils/focusFirst';

/**
 * Props of the export disclosure docked in the area panel: the person's choices, the frozen job and what exporting
 * the selection would write (null where it could not start). `onClose` fires as the section closes, so a result
 * the person has read can be put away.
 */
export type ExportSectionProps = {
    readonly request: ExportRequest;
    readonly job: ExportJobState;
    readonly estimate: ExportEstimate | null;
    readonly ready: boolean;
    readonly onRequestChange: (patch: Partial<ExportRequest>) => void;
    readonly onExport: () => void;
    readonly onCancel: () => void;
    readonly onClose: () => void;
};

function ExportSection({
    request,
    job,
    estimate,
    ready,
    onRequestChange,
    onExport,
    onCancel,
    onClose,
}: ExportSectionProps): ReactNode {
    const [open, setOpen] = useState(false);
    const toggle = useRef<HTMLButtonElement>(null);
    const body = useRef<HTMLDivElement>(null);
    const bodyId = useId();
    const wasRunning = useRef(false);
    const running = job.kind === 'running';
    const band = running ? exportBand(job.done, job.total, estimate?.plan ?? null) : null;

    // The control that held focus (Export, Cancel) goes when the job starts or ends: focus follows into the body.
    useEffect(() => {
        if (open) focusFirst(body.current);
    }, [open]);
    useEffect(() => {
        if (open && wasRunning.current && !running) focusFirst(body.current);
        wasRunning.current = running;
    }, [open, running]);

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
        <section className={cx(styles.root, open && styles.rootOpen)} onKeyDown={onKeyDown}>
            <button
                ref={toggle}
                type="button"
                className={styles.toggle}
                aria-expanded={open}
                aria-controls={bodyId}
                onClick={() => setOpenTo(!open)}
            >
                <span className={cx(styles.chevron, open && styles.chevronOpen)} aria-hidden="true">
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
                            running={running}
                            ready={ready}
                            onRequestChange={onRequestChange}
                            onExport={onExport}
                        />
                    )}
                    <ExportJob job={job} band={band} onCancel={onCancel} />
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
