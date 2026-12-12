/** Ratchet for boolean offences: unledgered offenders fail, and so does a ledger entry that is gone or clean. */
export function ledgerFailures(
    offences: ReadonlyMap<string, string[]>,
    allFiles: readonly string[],
    ledger: ReadonlyMap<string, string>,
): string[] {
    const failures: string[] = [];
    for (const [file, reasons] of offences)
        if (!ledger.has(file)) failures.push(`${file}: ${reasons.join('; ')}`);
    for (const [file] of ledger) {
        if (!allFiles.includes(file)) failures.push(`${file}: ledgered but gone, remove the entry`);
        else if (!offences.has(file))
            failures.push(`${file}: ledgered but clean now, remove the entry`);
    }
    return failures;
}
