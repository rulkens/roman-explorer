/**
 * CurveField — the tone curve as a graph: one handle per knot at its fixed input, dragged or
 * arrowed vertically. A handle is held between its neighbours, so the field never emits a falling
 * curve. A handle is an ARIA slider laid over the SVG so its target stays pixel-sized at any
 * graph size; `--x` / `--y` are its position as fractions of the graph. The line is the Hermite
 * the shader renders, not the straight joins between knots.
 */

import type { CSSProperties, KeyboardEvent, PointerEvent, ReactNode } from 'react';
import { useRef } from 'react';
import { curveSamples } from '../../../utils/display/curveSamples';
import { moveCurveKnot } from '../../../utils/processingRecipe/editor/moveCurveKnot';
import {
    KEY_STEP,
    KEY_STEP_LARGE,
    OUTPUT_DECIMALS,
    PERCENT,
    SAMPLES_PER_SEGMENT,
} from './CurveField.constants';
import styles from './CurveField.module.css';

/**
 * Props of the tone curve field: the knots' output levels and the edit that replaces them.
 * `curve` is CURVE_KNOTS output L values, each 0–1 (`ToneStep.curve`).
 * `onChange` gets the whole curve with one knot moved, never falling (`moveCurveKnot`).
 */
export type CurveFieldProps = {
    readonly label: string;
    readonly curve: readonly number[];
    readonly onChange: (curve: number[]) => void;
};

function CurveField({ label, curve, onChange }: CurveFieldProps): ReactNode {
    const graph = useRef<HTMLDivElement>(null);
    const last = curve.length - 1;
    const set = (k: number, y: number) => onChange(moveCurveKnot(curve, k, y));

    const onPointerMove = (k: number) => (e: PointerEvent<HTMLDivElement>) => {
        const box = graph.current;
        if (!box || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
        const { top, height } = box.getBoundingClientRect();
        set(k, 1 - (e.clientY - top) / height);
    };
    const onKeyDown = (k: number) => (e: KeyboardEvent<HTMLDivElement>) => {
        const step = e.shiftKey ? KEY_STEP_LARGE : KEY_STEP;
        const target = {
            ArrowUp: curve[k] + step,
            ArrowRight: curve[k] + step,
            ArrowDown: curve[k] - step,
            ArrowLeft: curve[k] - step,
            Home: 0,
            End: 1,
        }[e.key];
        if (target === undefined) return;
        e.preventDefault();
        set(k, target);
    };

    return (
        <div className={styles.root}>
            <span className={styles.label}>{label}</span>
            <div ref={graph} className={styles.graph}>
                <svg
                    className={styles.svg}
                    viewBox="0 0 1 1"
                    preserveAspectRatio="none"
                    aria-hidden
                >
                    <line className={styles.guide} x1="0" y1="1" x2="1" y2="0" />
                    <polyline
                        className={styles.line}
                        points={curveSamples(curve, SAMPLES_PER_SEGMENT)
                            .map(([x, y]) => `${x},${1 - y}`)
                            .join(' ')}
                    />
                </svg>
                {curve.map((y, k) => (
                    <div
                        key={k}
                        className={styles.handle}
                        style={{ '--x': k / last, '--y': y } as CSSProperties}
                        role="slider"
                        tabIndex={0}
                        aria-label={`${label} at input ${Math.round((k / last) * PERCENT)} %`}
                        aria-orientation="vertical"
                        aria-valuemin={k > 0 ? curve[k - 1] : 0}
                        aria-valuemax={k < last ? curve[k + 1] : 1}
                        aria-valuenow={y}
                        aria-valuetext={`input ${Math.round((k / last) * PERCENT)} %: output ${y.toFixed(OUTPUT_DECIMALS)}`}
                        onKeyDown={onKeyDown(k)}
                        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                        onPointerMove={onPointerMove(k)}
                    />
                ))}
            </div>
        </div>
    );
}

export default CurveField;
