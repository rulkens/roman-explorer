/** CameraIcon: a camera, the snapshot glyph; a check or a cross takes the lens's place to report how the last one went. */

import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

/**
 * CameraIcon's props: Icon's `size`, and `mark` to draw a check or a cross where the lens is.
 */
export type CameraIconProps = Pick<IconProps, 'size'> & {
    readonly mark?: 'check' | 'cross';
};

function CameraIcon({ size, mark }: CameraIconProps): ReactNode {
    return (
        <Icon size={size}>
            <path d="M3.5 8.5h4l1.5-2.5h6l1.5 2.5h4v10.5h-17z" />
            {mark === 'check' && <path d="M9.25 13.5l2 2 3.5-4" />}
            {mark === 'cross' && <path d="M10 11.5l4 4M14 11.5l-4 4" />}
            {!mark && <circle cx="12" cy="13.5" r="3.25" />}
        </Icon>
    );
}

export default CameraIcon;
