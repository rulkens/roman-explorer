/** ResetIcon: an arrow turning back on itself, the revert glyph (skymap's LoopPlayIcon loop, mirrored). */

import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

function ResetIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
    return (
        <Icon size={size}>
            <path d="M4 12a8 8 0 1 0 2.35-5.65M4 4v4.5h4.5" />
        </Icon>
    );
}

export default ResetIcon;
