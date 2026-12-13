import type { Recipe } from '@roman-explorer/shared/@types/recipe/Recipe';
import type { Step } from '@roman-explorer/shared/@types/recipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/recipe/StepKind';
import type { RecipeIssue } from '../../@types/recipe/RecipeIssue';
import { STEP_KINDS, STEP_REGISTRY } from '../../recipes/recipes.constants';
import { COLOUR_MODES } from '../../recipes/steps/colourStep.constants';
import { CURVE_KNOTS } from '../../recipes/steps/toneStep.constants';

const isRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === 'object' && v !== null && !Array.isArray(v);

/** Missing params fall back to the registry, so adding a param needs no version bump; colour's defaults depend on its mode. */
function withDefaults(kind: StepKind, raw: Record<string, unknown>): Step {
    const defaults: Record<string, unknown> = { ...STEP_REGISTRY[kind].defaults };
    if (kind === 'colour' && (raw.mode === 'fixed' || raw.mode === 'colormap'))
        Object.assign(defaults, COLOUR_MODES[raw.mode]);
    return { ...defaults, ...raw, kind } as Step;
}

/** Number, choice and curve params checked against the registry; a NaN or an unknown curve would reach the shader as is. */
function fieldIssues(kind: StepKind, step: Step, index: number): RecipeIssue[] {
    const { label, fields } = STEP_REGISTRY[kind];
    return fields.flatMap((field): RecipeIssue[] => {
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
        if (field.type !== 'choice' || field.options.some((o) => o.value === value)) return [];
        const allowed = field.options.map((o) => o.value).join(', ');
        return [{ step: index, message: `${label}: ${field.label} must be one of ${allowed}` }];
    });
}

/** Parses a persisted recipe; anything it cannot honour comes back as issues and the file is left untouched. */
export function parseRecipe(json: unknown): Recipe | RecipeIssue[] {
    if (!isRecord(json)) return [{ step: null, message: 'The recipe file is not a JSON object' }];
    if (json.version !== 1) {
        return [
            {
                step: null,
                message: `Recipe version ${String(json.version)} is not supported; this app reads version 1`,
            },
        ];
    }
    if (!Array.isArray(json.steps))
        return [{ step: null, message: 'The recipe has no steps list' }];

    for (const key of ['id', 'name'] as const) {
        if (typeof json[key] !== 'string' || json[key] === '')
            return [{ step: null, message: `The recipe has no ${key}; add a text "${key}"` }];
    }

    const issues: RecipeIssue[] = [];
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
            issues.push(...fieldIssues(kind as StepKind, step, index));
            found.set(kind as StepKind, step);
            indexOf.set(kind as StepKind, index);
        }
    });

    const colour = found.get('colour');
    const combine = found.get('combine') ?? STEP_REGISTRY.combine.defaults;
    if (
        colour?.kind === 'colour' &&
        colour.mode === 'colormap' &&
        combine.kind === 'combine' &&
        combine.mode !== 'add'
    ) {
        issues.push({
            step: indexOf.get('colour') ?? null,
            message: 'Colour map needs Combine set to Add',
        });
    }
    // A map has no chromaticity for a luminance layer to keep.
    if (colour?.kind === 'colour' && colour.mode === 'colormap' && found.has('luminance')) {
        issues.push({
            step: indexOf.get('luminance') ?? null,
            message: 'Luminance needs Colour set to Spread or Fixed',
        });
    }
    if (issues.length) return issues;

    const steps = STEP_KINDS.flatMap((kind) => {
        const step = found.get(kind);
        if (step) return [step];
        return STEP_REGISTRY[kind].required ? [STEP_REGISTRY[kind].defaults as Step] : [];
    });
    // Cloned so the result shares nothing with the registry defaults or the caller's input.
    return structuredClone({
        version: 1,
        id: json.id as string,
        name: json.name as string,
        updatedAt: typeof json.updatedAt === 'string' ? json.updatedAt : '',
        steps,
    });
}
