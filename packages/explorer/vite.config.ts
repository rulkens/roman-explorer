import { levelsPlugin } from '@roman-explorer/data/devServer/levelsPlugin';
import { processingRecipesPlugin } from '@roman-explorer/data/devServer/processingRecipesPlugin';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { weslStaticPlugin } from '../../tools/vite/weslStaticPlugin';

// levelsPlugin is TypeScript in a workspace package: the default config bundler leaves it to
// Node, which cannot resolve its extensionless imports, so the scripts load this file with
// `--configLoader runner`. weslStaticPlugin links `*.wesl?static` shader imports at build time.
export default defineConfig({
    plugins: [
        weslStaticPlugin({ weslToml: fileURLToPath(new URL('./wesl.toml', import.meta.url)) }),
        react(),
        levelsPlugin(),
        processingRecipesPlugin(),
    ],
    server: { proxy: { '/api': 'http://localhost:8787' } }, // wrangler dev, see packages/api
});
