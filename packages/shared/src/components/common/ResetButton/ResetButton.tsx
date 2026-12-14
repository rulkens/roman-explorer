/**
 * ResetButton — the icon-only revert. Disabled, not hidden, while there is nothing to revert, so the
 * row around it keeps its layout and its enabled state alone says something changed.
 */

import type { ReactNode } from 'react';
import IconButton from '../IconButton/IconButton';
import ResetIcon from '../../icons/ResetIcon/ResetIcon';
import { RESET_ICON_SIZE } from './ResetButton.constants';

/**
 * Props of a revert button: `label` is its accessible name and tooltip, e.g. "Reset Tone".
 * `disabled` while there is nothing to revert.
 */
export type ResetButtonProps = {
    readonly label: string;
    readonly disabled: boolean;
    readonly onClick: () => void;
};

function ResetButton({ label, disabled, onClick }: ResetButtonProps): ReactNode {
    return (
        <IconButton label={label} title={label} disabled={disabled} onClick={onClick}>
            <ResetIcon size={RESET_ICON_SIZE} />
        </IconButton>
    );
}

export default ResetButton;
