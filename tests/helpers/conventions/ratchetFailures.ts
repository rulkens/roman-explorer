/**
 * The ratchet idiom shared by the sweeps: a ledger of known offenders that may only shrink.
 * An unledgered offender fails; a ledgered one fails when it grew past its ceiling, no longer
 * exists, or no longer offends (the entry must then be removed).
 */
export function ratchetFailures(
    measured: ReadonlyMap<string, number>,
    limit: number,
    ledger: ReadonlyMap<string, number>,
    unit: string,
): string[] {
    const failures: string[] = [];
    for (const [path, size] of measured) {
        const ceiling = ledger.get(path);
        if (size > limit && ceiling === undefined)
            failures.push(`${path}: ${size} ${unit}, limit ${limit}`);
        else if (ceiling !== undefined && size > ceiling)
            failures.push(`${path}: ${size} ${unit} grew past its ledger ceiling ${ceiling}`);
    }
    for (const [path] of ledger) {
        const size = measured.get(path);
        if (size === undefined) failures.push(`${path}: ledgered but gone, remove the entry`);
        else if (size <= limit)
            failures.push(`${path}: ledgered but within ${limit} ${unit} now, remove the entry`);
    }
    return failures;
}
