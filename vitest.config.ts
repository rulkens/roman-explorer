import { defineConfig } from 'vitest/config';
import { weslStaticPlugin } from './tools/vite/weslStaticPlugin';

// Vitest does not inherit the explorer's Vite plugins, so `?static` shader imports need the
// linker registered again here.
export default defineConfig({
    plugins: [weslStaticPlugin('packages/explorer/wesl.toml')],
    test: { include: ['packages/*/tests/**/*.test.ts', 'tests/**/*.test.ts'] },
});
