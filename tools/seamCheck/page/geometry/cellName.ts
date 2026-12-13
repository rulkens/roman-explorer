/** `142p27x58y39` out of `r01020_p_v03003001005001_142p27x58y39_f158`. */
export function cellName(fileSetName: string): string {
    return fileSetName.split('_').at(-2) ?? fileSetName;
}
