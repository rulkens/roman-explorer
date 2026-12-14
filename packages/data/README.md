# data

## Roman Research Nexus access

`scripts/nexus.py` reads files from your Nexus server (https://roman.science.stsci.edu,
override with `NEXUS_URL`) through the Jupyter REST API. The token lives only in the
macOS Keychain.

1. Create a token at `https://roman.science.stsci.edu/hub/token`: name it, set an expiry,
   and give it the narrowest scope that can read your server's files.
2. Store it in your own terminal, so the token never lands in a chat transcript or shell
   history (the command prompts for it):

   ```
   security add-generic-password -s roman-nexus -a <nexus-username> -w
   ```

3. Use it (`npm run nexus -w @roman-explorer/data -- <command>`, or `python3 -I scripts/nexus.py`):

   - `status` shows the username and whether your server is running.
   - `ls <path>` lists type, name and size.
   - `get <path> [dest]` downloads a file (default `packages/data/nexus/<path>`, git-ignored).
   - `get-tree <path>` downloads a directory recursively.

If the server is not running, start it in the browser.

## Detector gains on Nexus

`detectorGains.json` holds one gain per program, filter and detector; every build divides each input by its gain. Measuring it streams every stacked pair (~1 GB in memory, nothing on disk), so it runs on the Nexus server, in a clone of this branch with `packages/data/mast/inventory.jsonl` present.

1. Measure, 8 shards in parallel (a rerun skips the pairs already done; observations land in `packages/data/build/gains/`):
   `npm run measure-gains -w @roman-explorer/data -- --shard=k/8` for k = 0…7.
2. Solve and commit: `npm run solve-gains -w @roman-explorer/data`. Check the printed ratios (raw F062 wfi16/wfi18 near 0.941, corrected within 0.005 of 1), then commit `packages/data/detectorGains.json`.
3. Rebuild: `npm run build-previews -w @roman-explorer/data -- --shard=k/8` for k = 0…7. The new table id makes every set stale.
4. Sync: copy the Nexus `.data-cache/levels` over the local shared cache (`scripts/nexus.py get-tree`), then merge. Until then, no session may run a dev server on the shared cache.

Changing a `GAIN_*` constant or `SKY_MATCH_STRIDE` makes `measure-gains` refuse the old files: delete them first.
