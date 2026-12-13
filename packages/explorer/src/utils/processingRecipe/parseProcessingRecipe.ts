import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { FieldSpec } from '../../@types/processingRecipe/editor/FieldSpec';
import type { ProcessingRecipeIssue } from '../../@types/processingRecipe/ProcessingRecipeIssue';
import {
    ORDERED_PARAMS,
    STEP_KINDS,
    STEP_REGISTRY,
} from '../../processingRecipes/processingRecipes.constants';
import { COLOUR_MODES } from '../../processingRecipes/steps/colourStep.constants';
import { CURVE_KNOTS } from '../../processingRecipes/steps/toneStep.constants';
import { IMAGING_FILTERS } from '../filters/filters.constants';
import { processingRecipeConflicts } from './processingRecipeConflicts';
import { defaultStep } from './steps/defaultStep';
import { upgradeV1 } from './upgradeV1';
import { isRecord } from '../fields/isRecord';

/** Missing params fall back to the registry, so adding a param needs no version bump; colour's defaults depend on its mode. A listed step without `enabled` is on, as files before the flag meant. */
function withDefaults(kind: StepKind, raw: Record<string, unknown>): Step {
    const defaults: Record<string, unknown> = { ...STEP_REGISTRY[kind].defaults, enabled: true };
    if (kind === 'colour' && raw.mode === 'colormap')
        Object.assign(defaults, COLOUR_MODES.colormap);
    return { ...defaults, ...raw, kind } as Step;
}

/** `enabled` is a boolean, and false only on a step that may be off. */
function enabledIssues(kind: StepKind, step: Step, index: number): ProcessingRecipeIssue[] {
    const { label, required } = STEP_REGISTRY[kind];
    if (typeof step.enabled !== 'boolean')
        return [{ step: index, message: `${label}: enabled must be true or false` }];
    if (required && !step.enabled)
        return [
            { step: index, message: `${label} cannot be switched off; remove "enabled": false` },
        ];
    return [];
}

/** A per-filter table: each value finite and above the spec's bound; a NaN or ∞ would reach the shader as is. */
function filterNumberIssues(
    label: string,
    field: Extract<FieldSpec, { type: 'filterNumbers' }>,
    table: unknown,
    index: number,
): ProcessingRecipeIssue[] {
    if (!isRecord(table))
        return [{ step: index, message: `${label}: ${field.label} must be a table of filters` }];
    return Object.entries(table).flatMap(([filter, entry]): ProcessingRecipeIssue[] => {
        const value = isRecord(entry) ? entry[field.field] : null;
        if (value === undefined) return [];
        const { above = -Infinity } = field;
        if (typeof value === 'number' && Number.isFinite(value) && value > above) return [];
        const bound = above === -Infinity ? 'a finite number' : `a number above ${above}`;
        const message = `${label}: ${filter}'s ${field.label} must be ${bound}`;
        return [{ step: index, message }];
    });
}

/** Number, choice, curve and per-filter params checked against the registry; a NaN or an unknown curve would reach the shader as is. */
function fieldIssues(kind: StepKind, step: Step, index: number): ProcessingRecipeIssue[] {
    const { label, fields } = STEP_REGISTRY[kind];
    return fields.flatMap((field): ProcessingRecipeIssue[] => {
        const value = (step as Record<string, unknown>)[field.key];
        if (value === undefined) return [];
        if (field.type === 'number') {
            const ok = typeof value === 'number' && value >= field.min && value <= field.max;
            if (ok) return [];
            const message = `${label}: ${field.label} must be a number from ${field.min} to ${field.max}`;
            return [{ step: index, message }];
        }
        if (field.type === 'curve') {
            const rising =
                Array.isArray(value) &&
                value.length === CURVE_KNOTS &&
                value.every(
                    (y, k) => typeof y === 'number' && y >= (k ? value[k - 1] : 0) && y <= 1,
                );
            if (rising) return [];
            const message = `${label}: ${field.label} points must rise from left to right, each from 0 to 1`;
            return [{ step: index, message }];
        }
        if (field.type === 'filterNumbers') return filterNumberIssues(label, field, value, index);
        if (field.type !== 'choice' || field.options.some((o) => o.value === value)) return [];
        const allowed = field.options.map((o) => o.value).join(', ');
        return [{ step: index, message: `${label}: ${field.label} must be one of ${allowed}` }];
    });
}

/** Each ORDERED_PARAMS pair of this step with its low at or above its high; a non-number is fieldIssues'. */
function orderIssues(kind: StepKind, step: Step, index: number): ProcessingRecipeIssue[] {
    const { label, fields } = STEP_REGISTRY[kind];
    const values = step as Record<string, unknown>;
    const labelOf = (key: string) => fields.find((f) => f.key === key)?.label ?? key;
    return ORDERED_PARAMS.filter((p) => p.kind === kind)
        .filter(({ low, high }) => {
            const [a, b] = [values[low], values[high]];
            return typeof a === 'number' && typeof b === 'number' && a >= b;
        })
        .map(({ low, high }) => ({
            step: index,
            message: `${label}: ${labelOf(low)} must be below ${labelOf(high)}`,
        }));
}

const isUnit = (v: unknown) => typeof v === 'number' && v >= 0 && v <= 1;

/** Each mix entry names an imaging filter once; a colour is three numbers from 0 to 1. */
function mixIssues(mix: unknown[]): ProcessingRecipeIssue[] {
    const seen = new Set<unknown>();
    return mix.flatMap((entry, i): ProcessingRecipeIssue[] => {
        const filter = isRecord(entry) ? entry.filter : undefined;
        const at = `Mix entry ${i + 1}`;
        if (!isRecord(entry) || !IMAGING_FILTERS.some(({ id }) => id === filter))
            return [{ step: null, message: `${at} names no imaging filter ('${String(filter)}')` }];
        if (seen.has(filter)) return [{ step: null, message: `${at} repeats ${String(filter)}` }];
        seen.add(filter);
        const { color } = entry;
        if (
            color === undefined ||
            (Array.isArray(color) && color.length === 3 && color.every(isUnit))
        )
            return [];
        return [
            {
                step: null,
                message: `${at}: ${String(filter)}'s color must be three numbers from 0 to 1`,
            },
        ];
    });
}

/** Parses a persisted processing recipe; anything it cannot honour comes back as issues and the file is left untouched. */
export function parseProcessingRecipe(input: unknown): ProcessingRecipe | ProcessingRecipeIssue[] {
    if (!isRecord(input)) return [{ step: null, message: 'The preset file is not a JSON object' }];
    const json = input.version === 1 ? upgradeV1(input) : input;
    if (json.version !== 2) {
        return [
            {
                step: null,
                message: `Preset version ${String(json.version)} is not supported; this app reads versions 1 and 2`,
            },
        ];
    }
    if (!Array.isArray(json.steps))
        return [{ step: null, message: 'The preset has no steps list' }];
    // No mix key reads as null, the area's default filters.
    const listed = json.mix ?? null;
    if (listed !== null && !Array.isArray(listed))
        return [{ step: null, message: "The preset's mix is neither a list nor null" }];

    for (const key of ['id', 'name'] as const) {
        if (typeof json[key] !== 'string' || json[key] === '')
            return [{ step: null, message: `The preset has no ${key}; add a text "${key}"` }];
    }

    const issues: ProcessingRecipeIssue[] = listed ? mixIssues(listed) : [];
    const found = new Map<StepKind, Step>();
    const indexOf = new Map<StepKind, number>();
    json.steps.forEach((raw: unknown, index) => {
        const kind = isRecord(raw) ? raw.kind : undefined;
        if (!isRecord(raw) || typeof kind !== 'string' || !Object.hasOwn(STEP_REGISTRY, kind)) {
            issues.push({
                step: index,
                message: `Unknown step kind '${String(kind)}'; remove it or use one of ${STEP_KINDS.join(', ')}`,
            });
        } else if (found.has(kind as StepKind)) {
            issues.push({ step: index, message: `Step '${kind}' appears twice; keep one` });
        } else {
            const step = withDefaults(kind as StepKind, raw);
            issues.push(...enabledIssues(kind as StepKind, step, index));
            issues.push(...fieldIssues(kind as StepKind, step, index));
            issues.push(...orderIssues(kind as StepKind, step, index));
            found.set(kind as StepKind, step);
            indexOf.set(kind as StepKind, index);
        }
    });

    // Rules see the steps in file order; their indexes map back to the file's.
    const fileSteps = [...found.values()];
    const fileIndexes = [...indexOf.values()];
    for (const { step, message } of processingRecipeConflicts(fileSteps))
        issues.push({ step: step === null ? null : fileIndexes[step], message });
    if (issues.length) return issues;

    const steps = STEP_KINDS.map((kind) => found.get(kind) ?? defaultStep(kind));
    const mix =
        (listed as MixLayer[] | null)
            ?.map(({ filter, color }) => (color ? { filter, color } : { filter }))
            .sort((a, b) => (a.filter < b.filter ? -1 : 1)) ?? null;
    // Cloned so the result shares nothing with the registry defaults or the caller's input.
    return structuredClone({
        version: 2,
        id: json.id as string,
        name: json.name as string,
        updatedAt: typeof json.updatedAt === 'string' ? json.updatedAt : '',
        mix,
        steps,
    });
}
