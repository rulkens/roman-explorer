import { levelsPlugin } from '@roman-explorer/data/devServer/levelsPlugin';
import { processingRecipesPlugin } from '@roman-explorer/data/devServer/processingRecipesPlugin';
import { snapshotPlugin } from '@roman-explorer/data/devServer/snapshotPlugin';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { weslStaticPlugin } from '../../tools/vite/weslStaticPlugin';

// levelsPlugin is TypeScript in a workspace package: the default config bundler leaves it to
// Node, which cannot resolve its extensionless imports, so the scripts load this file with
// `--configLoader runner`. weslStaticPlugin links `*.wesl?static` shader imports at build time.
// `.icc` is no asset type Vite knows, so the export's `sRGB-v4.icc?inline` needs it named (as in vitest.config).
export default defineConfig({
    plugins: [
        weslStaticPlugin(fileURLToPath(new URL('./wesl.toml', import.meta.url))),
        react(),
        levelsPlugin(),
        processingRecipesPlugin(),
        snapshotPlugin(),
    ],
    assetsInclude: ['**/*.icc'],
    server: { proxy: { '/api': 'http://localhost:8787' } }, // wrangler dev, see packages/api
});
