import { levelsPlugin } from '@roman-explorer/data/devServer/levelsPlugin';
import { recipesPlugin } from '@roman-explorer/data/devServer/recipesPlugin';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// levelsPlugin is TypeScript in a workspace package: the default config bundler leaves it to
// Node, which cannot resolve its extensionless imports, so the scripts load this file with
// `--configLoader runner`.
export default defineConfig({
    plugins: [react(), levelsPlugin(), recipesPlugin()],
    server: { proxy: { '/api': 'http://localhost:8787' } }, // wrangler dev, see packages/api
});
