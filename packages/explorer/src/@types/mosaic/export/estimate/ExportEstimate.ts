import type { FilePlan } from '../encoding/FilePlan';
import type { ExportPlan } from '../ExportPlan';
import type { ExportProblem } from '../ExportProblem';
import type { ExportLevel } from './ExportLevel';

/**
 * What exporting the selected area would write, as the panel shows it before the person starts.
 * `files` are the plan's files with their sizes and `total` their sum, `problem` why it cannot start (null when it
 * can). `levels` are all the levels the select offers.
 */
export type ExportEstimate = {
    plan: ExportPlan;
    files: FilePlan[];
    total: number;
    problem: ExportProblem | null;
    levels: ExportLevel[];
};
