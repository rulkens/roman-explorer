import { defineConfig } from 'vitest/config';
import { weslStaticPlugin } from './tools/vite/weslStaticPlugin';

// Vitest does not inherit the explorer's Vite plugins, so `?static` shader imports need the
// linker registered again here, and the export's ICC profile (`*.icc?inline`) its asset type.
export default defineConfig({
    plugins: [weslStaticPlugin('packages/explorer/wesl.toml')],
    assetsInclude: ['**/*.icc'],
    test: { include: ['packages/*/tests/**/*.test.ts', 'tests/**/*.test.ts'] },
});
