-- 1 when the coadd's L3 sat in the level store at seed time (packages/data/src/buildIndex.ts); a fact, not a plan.
ALTER TABLE coadd ADD COLUMN has_preview INTEGER NOT NULL DEFAULT 0;
