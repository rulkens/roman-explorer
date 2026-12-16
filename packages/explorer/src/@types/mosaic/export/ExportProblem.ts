/**
 * Why an export is refused before it starts.
 * `fileTooLarge`: a file would pass its format's size cap.
 * `frameTooLarge`: the frame's edge passes EXPORT_MAX_EDGE_PX.
 */
export type ExportProblem = 'fileTooLarge' | 'frameTooLarge';
