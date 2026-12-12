/** Where `npm run build-index` writes the coverage MOC (see MOC in packages/data buildIndex.constants.ts), as Vite serves it. */
export const COVERAGE_URL = '/data/coverage.moc.json';
export const COVERAGE_HINT = 'The coverage map is missing. Run `npm run build-index`.';
export const FAILED_HINT =
    'Set up the index with `npm run build-index`, `npm run migrate` and `npm run seed`, then start the API with `npm run dev:api`.';
