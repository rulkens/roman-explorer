import type { FilePlan } from '../encoding/FilePlan';
import type { ExportPlan } from '../ExportPlan';
import type { ExportProblem } from '../ExportProblem';
import type { StackLayer } from '../StackLayer';
import type { ExportLevel } from './ExportLevel';

/**
 * What exporting the selected area would write, as the panel shows it before the person starts.
 * `files` are the plan's files with their sizes, `problem` why it cannot start (null when it can).
 * `levels` are all the levels the select offers; `mix` is every filter of the area with its hue, ticked or not.
 */
export type ExportEstimate = {
    plan: ExportPlan;
    files: FilePlan[];
    problem: ExportProblem | null;
    levels: ExportLevel[];
    mix: StackLayer[];
};
