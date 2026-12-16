/**
 * The file layout an export writes.
 * `tiffSet`: one classic TIFF per filter plus one for the composite.
 * `psb`: one layered Photoshop big document.
 */
export type ExportFormat = 'tiffSet' | 'psb';
