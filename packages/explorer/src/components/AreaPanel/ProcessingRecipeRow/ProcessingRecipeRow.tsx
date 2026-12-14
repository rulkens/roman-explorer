/**
 * ProcessingRecipeRow — pick a processing recipe, reset it and save it as a new one on the picker's
 * line, save or delete a saved one on the line under it, and say what became of the last save. The
 * picker gives up width first, so the line holds at phone width. Reset is the modified signal: live
 * when the processing recipe differs from its source, muted otherwise.
 * "Deleted · Undo" outranks the save status while it shows: it is the newer fact and the
 * only one the person can still act on. The save status shows only while the processing recipe is
 * unmodified: after an edit it would describe a version that is no longer on screen.
 */

import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import Select from '@roman-explorer/shared/components/common/Select/Select';
import type { DiskStatus } from '../../../@types/processingRecipe/DiskStatus';
import type { ProcessingRecipeIssue } from '../../../@types/processingRecipe/ProcessingRecipeIssue';
import type { ProcessingRecipeOption } from '../../../@types/processingRecipe/editor/ProcessingRecipeOption';
import {
    DELETE_LABEL,
    DELETED_TEXT,
    PRESETS_GROUP,
    PROCESSING_RECIPE_LABEL,
    RESET_LABEL,
    SAVED_GROUP,
    SAVE_LABEL,
    UNDO_LABEL,
    saveStatusText,
} from './ProcessingRecipeRow.constants';
import ResetButton from '@roman-explorer/shared/components/common/ResetButton/ResetButton';
import SaveAs from './SaveAs/SaveAs';
import styles from './ProcessingRecipeRow.module.css';

/**
 * Props of the processing recipe row: the select's options, the current processing recipe's state, and its actions.
 * `currentId` is the select's value; `modified` says the processing recipe differs from that source.
 * `disk` and `diskReason` are the last save's outcome; `deleted` shows "Deleted · Undo".
 */
export type ProcessingRecipeRowProps = {
    readonly presets: ProcessingRecipeOption[];
    readonly saved: ProcessingRecipeOption[];
    /** The current processing recipe when its source was deleted: no preset or saved option names it. */
    readonly orphan: ProcessingRecipeOption | null;
    readonly currentId: string;
    readonly modified: boolean;
    readonly disk: DiskStatus;
    readonly diskReason: string | null;
    readonly issues: ProcessingRecipeIssue[];
    /** True when the source is a user-saved processing recipe: only those are saved over or deleted. */
    readonly sourceIsSaved: boolean;
    readonly deleted: boolean;
    readonly onChoose: (id: string) => void;
    readonly onReset: () => void;
    readonly onSave: () => void;
    readonly onSaveAs: (name: string) => void;
    readonly onDelete: () => void;
    readonly onUndo: () => void;
};

function ProcessingRecipeRow({
    presets,
    saved,
    orphan,
    currentId,
    modified,
    disk,
    diskReason,
    issues,
    sourceIsSaved,
    deleted,
    onChoose,
    onReset,
    onSave,
    onSaveAs,
    onDelete,
    onUndo,
}: ProcessingRecipeRowProps): ReactNode {
    const selectId = useId();
    const deleteButton = useRef<HTMLButtonElement>(null);
    const undone = useRef(false);

    // Undo unmounts itself; Delete comes back once the store has the processing recipe again.
    useEffect(() => {
        if (!sourceIsSaved || !undone.current) return;
        undone.current = false;
        deleteButton.current?.focus();
    }, [sourceIsSaved]);

    function undo() {
        undone.current = true;
        onUndo();
    }

    return (
        <div className={styles.root}>
            <label htmlFor={selectId} className={styles.label}>
                {PROCESSING_RECIPE_LABEL}
            </label>
            <div className={styles.field}>
                <Select
                    fill
                    id={selectId}
                    value={currentId}
                    options={[
                        ...(orphan ? [orphan.id] : []),
                        { label: PRESETS_GROUP, options: presets.map(({ id }) => id) },
                        ...(saved.length > 0
                            ? [{ label: SAVED_GROUP, options: saved.map(({ id }) => id) }]
                            : []),
                    ]}
                    labels={Object.fromEntries(
                        [...(orphan ? [orphan] : []), ...presets, ...saved].map(({ id, name }) => [
                            id,
                            name,
                        ]),
                    )}
                    onChange={onChoose}
                />
                <ResetButton
                    label={RESET_LABEL}
                    disabled={!modified || !!orphan}
                    onClick={onReset}
                />
                <SaveAs
                    takenNames={[...presets, ...saved].map(({ name }) => name)}
                    onSaveAs={onSaveAs}
                />
            </div>
            {sourceIsSaved && (
                <div className={styles.line}>
                    {modified && (
                        <Button variant="ghost" onClick={onSave}>
                            {SAVE_LABEL}
                        </Button>
                    )}
                    <Button ref={deleteButton} variant="ghost" onClick={onDelete}>
                        {DELETE_LABEL}
                    </Button>
                </div>
            )}
            {deleted ? (
                <p className={styles.status} role="status">
                    {DELETED_TEXT}
                    <Button variant="ghost" autoFocus onClick={undo}>
                        {UNDO_LABEL}
                    </Button>
                </p>
            ) : (
                <p className={styles.status} role="status">
                    {!modified && saveStatusText(disk, diskReason)}
                </p>
            )}
            {issues.length > 0 && (
                <ul className={styles.issues} role="alert">
                    {issues.map(({ message }, i) => (
                        <li key={i}>{message}</li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default ProcessingRecipeRow;
