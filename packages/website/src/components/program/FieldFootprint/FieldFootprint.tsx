import type { Footprint } from '@roman-explorer/data/@types/programs/Footprint';
import styles from './FieldFootprint.module.css';

/**
 * A field's footprint, drawn from its filled-cell raster: north up, east left, scaled to the box.
 * `label` names it for a screen reader.
 */
export type FieldFootprintProps = { footprint: Footprint; label: string };

function FieldFootprint({ footprint: { size, path }, label }: FieldFootprintProps) {
    return (
        <svg
            className={styles.root}
            viewBox={`0 0 ${size[0]} ${size[1]}`}
            role="img"
            aria-label={label}
            shapeRendering="crispEdges"
        >
            <path className={styles.cells} d={path} />
        </svg>
    );
}

export default FieldFootprint;
