import { useEffect } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import cx from 'classnames';
import type { ClipSide } from '../../../../@types/overlay/histogram/ClipSide';
import type { RgbChannel } from '../../../../@types/overlay/histogram/RgbChannel';
import { cssRgb } from '../../../../utils/color/css/cssRgb';
import { clipShare } from '../../../../utils/mosaic/histogram/clipShare';
import { CLIP_TINTS, RGB_CHANNELS } from '../../../../utils/mosaic/histogram/histogram.constants';
import {
    CLIP_LABELS,
    CLIP_NAMES,
    CLIP_NONE,
    TRIANGLE_POINTS,
    TRIANGLE_SIZE,
} from './ClipToggle.constants';
import styles from './ClipToggle.module.css';

/**
 * Props of one clip triangle: its end, which channels clip there, its share and whether it is pinned.
 */
export type ClipToggleProps = {
    readonly side: ClipSide;
    readonly channels: Readonly<Record<RgbChannel, boolean>>;
    readonly share: number;
    readonly pressed: boolean;
    readonly disabled: boolean;
    readonly onToggle: () => void;
    readonly onPreview: (on: boolean) => void;
};

function ClipToggle({
    side,
    channels,
    share,
    pressed,
    disabled,
    onToggle,
    onPreview,
}: ClipToggleProps): ReactNode {
    const lit = RGB_CHANNELS.filter((channel) => channels[channel]);
    // A disabled button gets no pointer-leave, so a hover over it would otherwise outlast its data.
    // Keyed on `disabled` alone: onPreview is a new closure each render.
    useEffect(() => {
        if (disabled) onPreview(false);
    }, [disabled]);
    return (
        <button
            type="button"
            className={cx(styles.root, styles[side], pressed && styles.pressed)}
            style={{ '--clip-tint': cssRgb(CLIP_TINTS[side]) } as CSSProperties}
            aria-pressed={pressed}
            aria-label={`${CLIP_NAMES[side]}, ${disabled ? CLIP_NONE : clipShare(share)}`}
            disabled={disabled}
            onClick={onToggle}
            // Touch has no hover: a tap only toggles.
            onPointerEnter={(event) => event.pointerType === 'mouse' && onPreview(true)}
            onPointerLeave={(event) => event.pointerType === 'mouse' && onPreview(false)}
        >
            <svg
                className={styles.triangle}
                viewBox={`0 0 ${TRIANGLE_SIZE} ${TRIANGLE_SIZE}`}
                aria-hidden="true"
            >
                <polygon className={styles.outline} points={TRIANGLE_POINTS[side]} />
                {lit.map((channel) => (
                    <polygon
                        key={channel}
                        className={cx(styles.channel, styles[channel])}
                        points={TRIANGLE_POINTS[side]}
                    />
                ))}
            </svg>
            <span className={styles.label}>{CLIP_LABELS[side]}</span>
            <span className={styles.share}>{disabled ? CLIP_NONE : clipShare(share)}</span>
        </button>
    );
}

export default ClipToggle;
