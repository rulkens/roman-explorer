-- Index of MAST, not a mirror. packages/data/src/utils/seedSql.ts writes rows for exactly these tables.
CREATE TABLE skycell (name TEXT PRIMARY KEY, hp INTEGER NOT NULL, corners TEXT NOT NULL) STRICT;
CREATE INDEX skycell_hp ON skycell (hp);
CREATE TABLE program (id INTEGER PRIMARY KEY, title TEXT NOT NULL) STRICT;
CREATE TABLE skycell_program (skycell TEXT NOT NULL, program INTEGER NOT NULL, PRIMARY KEY (skycell, program)) STRICT, WITHOUT ROWID;
CREATE TABLE coadd (skycell TEXT NOT NULL, filter TEXT NOT NULL, file_set_name TEXT NOT NULL, program INTEGER NOT NULL,
  exposure_time REAL NOT NULL, PRIMARY KEY (skycell, filter)) STRICT, WITHOUT ROWID;
