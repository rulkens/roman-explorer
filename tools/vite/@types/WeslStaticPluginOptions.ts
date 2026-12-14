/**
 * The options of `weslStaticPlugin`.
 * `weslToml` is the absolute (or cwd-relative) path of the wesl.toml whose `include`/`root` it
 * links against; it defaults to `<cwd>/wesl.toml`.
 */
export type WeslStaticPluginOptions = {
    readonly weslToml?: string;
};
