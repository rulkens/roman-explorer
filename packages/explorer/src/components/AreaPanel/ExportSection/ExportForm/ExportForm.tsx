import type { CSSProperties, ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import Select from '@roman-explorer/shared/components/common/Select/Select';
import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportRequest } from '../../../../@types/mosaic/export/ExportRequest';
import { cssRgb } from '../../../../utils/color/css/cssRgb';
import { exportLevelLabel } from '../../../../utils/mosaic/export/view/exportLevelLabel';
import { exportProblemText } from '../../../../utils/mosaic/export/view/exportProblemText';
import { formatBytes } from '../../../../utils/mosaic/export/view/formatBytes';
import {
    EXPORT_LABEL,
    FILES_LEGEND,
    FILTERS_LEGEND,
    FORMAT_LABELS,
    FORMAT_LEGEND,
    FORMATS,
    LEVEL_LABEL,
    NAME_BREAK,
    TOTAL_LABEL,
} from './ExportForm.constants';
import styles from './ExportForm.module.css';

/**
 * Props of the export choices: level, filters, format, the files they make and the Export button.
 * `running` freezes every choice, `ready` is whether the mosaic has loaded; either turns the button off.
 */
export type ExportFormProps = {
    readonly request: ExportRequest;
    readonly estimate: ExportEstimate;
    readonly running: boolean;
    readonly ready: boolean;
    readonly onRequestChange: (patch: Partial<ExportRequest>) => void;
    readonly onExport: () => void;
};

function ExportForm({
    request,
    estimate,
    running,
    ready,
    onRequestChange,
    onExport,
}: ExportFormProps): ReactNode {
    const { files, levels, mix, problem } = estimate;
    const { level, format, skipped } = request;
    const labels = Object.fromEntries(levels.map((l) => [String(l.level), exportLevelLabel(l)]));
    const total = files.reduce((sum, { size }) => sum + size, 0);
    const toggleFilter = (filter: string) =>
        onRequestChange({
            skipped: skipped.includes(filter)
                ? skipped.filter((f) => f !== filter)
                : [...skipped, filter],
        });

    return (
        <fieldset className={styles.root} disabled={running}>
            <div className={styles.row}>
                <label htmlFor="export-level" className={styles.label}>
                    {LEVEL_LABEL}
                </label>
                <Select
                    id="export-level"
                    fill
                    size="small"
                    value={String(level)}
                    options={levels.map((l) => String(l.level))}
                    labels={labels}
                    onChange={(value) => onRequestChange({ level: Number(value) })}
                />
            </div>
            <fieldset className={styles.group}>
                <legend className={styles.label}>{FILTERS_LEGEND}</legend>
                <ul className={styles.list}>
                    {mix.map(({ filter, rgb }) => (
                        <li key={filter}>
                            <label className={styles.choice}>
                                <input
                                    type="checkbox"
                                    checked={!skipped.includes(filter)}
                                    onChange={() => toggleFilter(filter)}
                                />
                                <span
                                    className={styles.swatch}
                                    style={{ '--hue': cssRgb(rgb) } as CSSProperties}
                                    aria-hidden="true"
                                />
                                {filter}
                            </label>
                        </li>
                    ))}
                </ul>
            </fieldset>
            <fieldset className={styles.group}>
                <legend className={styles.label}>{FORMAT_LEGEND}</legend>
                <div className={styles.formats}>
                    {FORMATS.map((each) => (
                        <label key={each} className={styles.choice}>
                            <input
                                type="radio"
                                name="export-format"
                                checked={format === each}
                                onChange={() => onRequestChange({ format: each })}
                            />
                            {FORMAT_LABELS[each]}
                        </label>
                    ))}
                </div>
            </fieldset>
            <section className={styles.group} aria-label={FILES_LEGEND}>
                <ul className={styles.files}>
                    {files.map(({ name, size }) => (
                        <li key={name} className={styles.file}>
                            <span className={styles.name}>
                                {name
                                    .split(NAME_BREAK)
                                    .flatMap((part, i) => [i > 0 && <wbr key={i} />, part])}
                            </span>
                            <span className={styles.size}>{formatBytes(size)}</span>
                        </li>
                    ))}
                    <li className={styles.total}>
                        <span>{TOTAL_LABEL}</span>
                        <span className={styles.size}>{formatBytes(total)}</span>
                    </li>
                </ul>
                {problem && (
                    <p className={styles.problem} role="status">
                        {exportProblemText(problem, estimate)}
                    </p>
                )}
            </section>
            <Button
                variant="primary"
                className={styles.button}
                disabled={running || !ready || problem !== null}
                onClick={onExport}
            >
                {EXPORT_LABEL}
            </Button>
        </fieldset>
    );
}

export default ExportForm;
