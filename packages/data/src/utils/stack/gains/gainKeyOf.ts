/** `<program>/<FILTER>/<DETECTOR>` of an input file name: `r0108301003001001001_0001_wfi11_f158_cal.asdf` → `1083/F158/WFI11`. Throws on any other shape. */
export function gainKeyOf(member: string): string {
    const m = /^r(\d{5})\d+_\d+_(wfi\d+)_(f\d+)_cal\.asdf$/i.exec(member);
    if (!m) throw new Error(`gains: not an input file name: ${member}`);
    return `${Number(m[1])}/${m[3].toUpperCase()}/${m[2].toUpperCase()}`;
}
