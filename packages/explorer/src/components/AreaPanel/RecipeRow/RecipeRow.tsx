/**
 * RecipeRow — pick, reset, save and delete a recipe, and say what became of the last save.
 * "Deleted · Undo" outranks the save status while it shows: it is the newer fact and the
 * only one the person can still act on. Save as… keeps a typed name on a click away.
 */

import { useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { DiskStatus } from '../../../@types/recipe/DiskStatus';
import type { RecipeIssue } from '../../../@types/recipe/RecipeIssue';
import type { RecipeOption } from '../../../@types/recipe/RecipeOption';
import {
    DELETE_LABEL,
    DELETED_TEXT,
    MODIFIED_TEXT,
    NAME_LABEL,
    NAME_PLACEHOLDER,
    PRESETS_GROUP,
    RECIPE_LABEL,
    RESET_LABEL,
    SAVED_GROUP,
    SAVE_AS_LABEL,
    SAVE_LABEL,
    UNDO_LABEL,
    saveStatusText,
} from './RecipeRow.constants';
import styles from './RecipeRow.module.css';

export type RecipeRowProps = {
    readonly presets: RecipeOption[];
    readonly saved: RecipeOption[];
    readonly sourceId: string;
    readonly modified: boolean;
    readonly disk: DiskStatus;
    readonly diskReason: string | null;
    readonly issues: RecipeIssue[];
    /** True when the source is a user-saved recipe: only those are saved over or deleted. */
    readonly sourceIsSaved: boolean;
    readonly deleted: boolean;
    readonly onChoose: (id: string) => void;
    readonly onReset: () => void;
    readonly onSave: () => void;
    readonly onSaveAs: (name: string) => void;
    readonly onDelete: () => void;
    readonly onUndo: () => void;
};

function RecipeRow({
    presets,
    saved,
    sourceId,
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
}: RecipeRowProps): ReactNode {
    const [naming, setNaming] = useState(false);
    const [draft, setDraft] = useState('');
    const status = saveStatusText(disk, diskReason);

    const commitName = () => {
        const name = draft.trim();
        // A nameless recipe would fail to load next time, so an empty name stays open.
        if (!name) return;
        onSaveAs(name);
        setNaming(false);
        setDraft('');
    };
    const handleNameKey = (e: KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter') commitName();
        if (e.key === 'Escape') {
            e.stopPropagation();
            setNaming(false);
        }
    };

    return (
        <div className={styles.root}>
            <div className={styles.line}>
                <label className={styles.label}>
                    {RECIPE_LABEL}
                    <select
                        className={styles.select}
                        value={sourceId}
                        onChange={(e) => onChoose(e.target.value)}
                    >
                        <optgroup label={PRESETS_GROUP}>
                            {presets.map(({ id, name }) => (
                                <option key={id} value={id}>
                                    {name}
                                </option>
                            ))}
                        </optgroup>
                        {saved.length > 0 && (
                            <optgroup label={SAVED_GROUP}>
                                {saved.map(({ id, name }) => (
                                    <option key={id} value={id}>
                                        {name}
                                    </option>
                                ))}
                            </optgroup>
                        )}
                    </select>
                </label>
            </div>
            <div className={styles.line}>
                {modified && <span className={styles.modified}>{MODIFIED_TEXT}</span>}
                {modified && (
                    <Button variant="ghost" onClick={onReset}>
                        {RESET_LABEL}
                    </Button>
                )}
                {modified && sourceIsSaved && (
                    <Button variant="ghost" onClick={onSave}>
                        {SAVE_LABEL}
                    </Button>
                )}
                {naming ? (
                    <input
                        className={styles.name}
                        type="text"
                        autoFocus
                        autoComplete="off"
                        aria-label={NAME_LABEL}
                        placeholder={NAME_PLACEHOLDER}
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        onKeyDown={handleNameKey}
                    />
                ) : (
                    <Button variant="ghost" onClick={() => setNaming(true)}>
                        {SAVE_AS_LABEL}
                    </Button>
                )}
                {sourceIsSaved && (
                    <Button variant="ghost" onClick={onDelete}>
                        {DELETE_LABEL}
                    </Button>
                )}
            </div>
            {deleted ? (
                <p className={styles.status} role="status">
                    {DELETED_TEXT}
                    <Button variant="ghost" onClick={onUndo}>
                        {UNDO_LABEL}
                    </Button>
                </p>
            ) : (
                <p className={styles.status} role="status">
                    {status}
                </p>
            )}
            {issues.length > 0 && (
                <ul className={styles.issues} role="alert">
                    {issues.map(({ step, message }) => (
                        <li key={`${step}:${message}`}>{message}</li>
                    ))}
                </ul>
            )}
        </div>
    );
}

export default RecipeRow;
