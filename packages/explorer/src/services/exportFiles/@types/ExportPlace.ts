/**
 * Where a picked export target puts its files: a new folder for tiffSet, the saved file for psb.
 * `name` is the folder or file the person sees; `file` gets the handle a file name writes to.
 * `removeCreated` removes what the pick created, never an entry the person had before.
 */
export type ExportPlace = {
    name: string;
    file(name: string): Promise<FileSystemFileHandle>;
    removeCreated(): Promise<void>;
};
