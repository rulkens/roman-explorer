import { useId } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import Select from '@roman-explorer/shared/components/common/Select/Select';
import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportFormat } from '../../../../@types/mosaic/export/ExportFormat';
import type { ExportRequest } from '../../../../@types/mosaic/export/ExportRequest';
import type { ExportDelivery } from '../../../../@types/mosaic/export/files/ExportDelivery';
import { cssRgb } from '../../../../utils/color/css/cssRgb';
import { exportLevelLabel } from '../../../../utils/mosaic/export/view/exportLevelLabel';
import { exportProblemText } from '../../../../utils/mosaic/export/view/exportProblemText';
import {
    EXPORT_LABEL,
    FILTERS_LEGEND,
    FORMAT_LABELS,
    FORMAT_LEGEND,
    FORMATS,
    LEVEL_LABEL,
} from './ExportForm.constants';
import styles from './ExportForm.module.css';

/**
 * Props of the export choices: level, filters, format, why they cannot export (if so) and the Export button.
 * `mix` is every filter of the area, ticked or not, `colours` their hues. `busy` freezes every choice, `ready` is
 * whether the mosaic has loaded; either turns the button off. `deliveries` picks each format's label: a TIFF set
 * that downloads arrives as a zip, not a folder.
 */
export type ExportFormProps = {
    readonly request: ExportRequest;
    readonly estimate: ExportEstimate;
    readonly mix: MixLayer[];
    readonly colours: Record<FilterId, Vec3>;
    readonly busy: boolean;
    readonly ready: boolean;
    readonly deliveries: Record<ExportFormat, ExportDelivery>;
    readonly onRequestChange: (patch: Partial<ExportRequest>) => void;
    readonly onExport: () => void;
};

function ExportForm({
    request,
    estimate,
    mix,
    colours,
    busy,
    ready,
    deliveries,
    onRequestChange,
    onExport,
}: ExportFormProps): ReactNode {
    const levelId = useId();
    const formatName = useId();
    const { levels, problem } = estimate;
    const { level, format, skipped } = request;
    const labels = Object.fromEntries(levels.map((l) => [String(l.level), exportLevelLabel(l)]));
    const toggleFilter = (filter: FilterId) =>
        onRequestChange({
            skipped: skipped.includes(filter)
                ? skipped.filter((f) => f !== filter)
                : [...skipped, filter],
        });

    return (
        <fieldset className={styles.root} disabled={busy}>
            <div className={styles.row}>
                <label htmlFor={levelId} className={styles.label}>
                    {LEVEL_LABEL}
                </label>
                <Select
                    id={levelId}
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
                    {mix.map(({ filter }) => (
                        <li key={filter}>
                            <label className={styles.choice}>
                                <input
                                    type="checkbox"
                                    checked={!skipped.includes(filter)}
                                    onChange={() => toggleFilter(filter)}
                                />
                                <span
                                    className={styles.swatch}
                                    style={{ '--hue': cssRgb(colours[filter]) } as CSSProperties}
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
                                name={formatName}
                                checked={format === each}
                                onChange={() => onRequestChange({ format: each })}
                            />
                            {FORMAT_LABELS[each][deliveries[each]]}
                        </label>
                    ))}
                </div>
            </fieldset>
            {problem && (
                <p className={styles.problem} role="status">
                    {exportProblemText(problem, estimate)}
                </p>
            )}
            <Button
                variant="primary"
                className={styles.button}
                disabled={busy || !ready || problem !== null}
                onClick={onExport}
            >
                {EXPORT_LABEL}
            </Button>
        </fieldset>
    );
}

export default ExportForm;
