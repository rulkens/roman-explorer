/**
 * `device.createShaderModule` that, in dev, logs a compile error beside the WGSL it came from.
 *
 * What reaches the compiler is one linked string (the `?static` WESL output; before that, the
 * concatenated modules), so its error line numbers point into THAT string, not a source file;
 * reading the linked WGSL is the only way back. Gated on `import.meta.env.DEV`, so production
 * strips the branch and never ships the source twice. `getCompilationInfo` is not awaited, so
 * module creation stays synchronous. Every shader module in app and tools goes through here.
 */
export function createShaderModuleWithDevLog(
    device: GPUDevice,
    code: string,
    label: string,
): GPUShaderModule {
    const module = device.createShaderModule({ code, label });
    if (import.meta.env.DEV) {
        void module.getCompilationInfo().then((info) => {
            const errors = info.messages.filter((m) => m.type === 'error');
            if (errors.length > 0) {
                const lines = code.split('\n');
                // The compiler's messages first and uncollapsed: they map the failure to a fix.
                // Some backends (iOS WebKit) reject WGSL Chrome accepts; the message text and
                // the offending line are the only way to see why.
                for (const m of errors) {
                    const ln = Number(m.lineNum) || 0;
                    const src = ln > 0 ? lines[ln - 1] : '(unknown line)';
                    console.error(
                        `[${label}] WGSL COMPILE ERROR @ line ${m.lineNum}:${m.linePos}: ${m.message}\n  > ${src}`,
                    );
                }
                console.groupCollapsed(`[${label}] linked WGSL (for error line lookup)`);
                console.log(code);
                console.groupEnd();
            }
        });
    }
    return module;
}
