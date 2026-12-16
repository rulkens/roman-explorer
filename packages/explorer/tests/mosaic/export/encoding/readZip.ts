import { execFileSync } from 'node:child_process';

/** Test-only: Python's zipfile as the independent reader; it checks every CRC (testzip) and needs zip64 right. */
export function readZip(bytes: Uint8Array): {
    bad: string | null;
    files: Record<string, number[]>;
} {
    const script = [
        'import io, json, sys, zipfile',
        'z = zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))',
        'print(json.dumps({"bad": z.testzip(), "files": {i.filename: list(z.read(i)) for i in z.infolist()}}))',
    ].join('\n');
    return JSON.parse(execFileSync('python3', ['-c', script], { input: bytes }).toString());
}
