/** Starts the browser's download of `file` as `name`; returns the object URL, which must outlive the download. */
export function handOver(file: File, name: string): string {
    const url = URL.createObjectURL(file);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = name;
    anchor.click();
    return url;
}
