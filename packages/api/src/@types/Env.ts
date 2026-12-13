/**
 * The API Worker's bindings, as wrangler.jsonc declares them.
 * `INDEX_DB` is the D1 skycell index that `seedSql` fills.
 */
export type Env = { INDEX_DB: D1Database };
