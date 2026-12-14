/** ReloadIcon: a clockwise arrow closing on itself, the refresh glyph (ResetIcon mirrored, which reverts). */

import type { ReactNode } from 'react';
import Icon, { type IconProps } from '../../Icon/Icon';

function ReloadIcon({ size }: Pick<IconProps, 'size'>): ReactNode {
    return (
        <Icon size={size}>
            <path d="M20 12a8 8 0 1 1-2.35-5.65M20 4v4.5h-4.5" />
        </Icon>
    );
}

export default ReloadIcon;
