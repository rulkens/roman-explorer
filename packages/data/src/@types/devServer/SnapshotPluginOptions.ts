/**
 * Options of the dev server's `/snapshot` plugin: the main checkout the snapshot file is written under.
 * Tests swap in a temp folder; the dev server asks git (`gitCommonDir`), as the levels cache does.
 */
export type SnapshotPluginOptions = { root?: string };
