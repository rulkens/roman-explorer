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

`detectorGains.json` holds one gain per program, filter and detector; every build divides each input by its gain. Measuring streams every stacked pair through memory (nothing on disk), so it runs on the Nexus server, in a clone of the repo with `packages/data/mast/inventory.jsonl` present. Run each step from the clone's root.

1. Measure. Clear `packages/data/build/gains/` for a fresh measure. Each shard holds the ~1 GB plan plus up to `VISIT_BUDGET` visits (~3 GB), so 8 shards take ~32 GB of the 61 GB box. A rerun skips the pairs already done:
   `for k in 0 1 2 3 4 5 6 7; do npm run measure-gains -w @roman-explorer/data -- --shard=$k/8 > measure-$k.log 2>&1 & done; wait`
2. Solve: `npm run solve-gains -w @roman-explorer/data`. It estimates the edge overdispersion by 10-fold cross-validation (printed with the held-out corrected median and spread, and recorded in the table), solves per connected group, and leaves at gain 1 any group with a gain beyond `GAIN_MAX_LOG_RATIO`, logged as a model misfit (likely a colour term). Check the printed ratios and the misfit list. Fetch the table (`npm run nexus -w @roman-explorer/data -- get <clone>/packages/data/detectorGains.json packages/data/detectorGains.json`) and commit it locally; the Nexus clone keeps the same bytes, so the same id.
3. Rebuild, same loop shape: `for k in 0 1 2 3 4 5 6 7; do npm run build-previews -w @roman-explorer/data -- --shard=$k/8 > build-$k.log 2>&1 & done; wait`. The new table id makes every set stale.
4. Sync, in tars of ≤ 3 GB (`get-tree` would fetch ~87k files one request at a time). On Nexus, from the clone root, then check each tar is ≤ 3 GB (else raise the 6):
   `ls .data-cache/levels | split -n r/6 - /tmp/levels-part- && for f in /tmp/levels-part-*; do tar -cf .data-cache/$(basename $f).tar -C .data-cache/levels $(cat $f); done && ls -l .data-cache/*.tar`
   Locally, from the main checkout (`get` lands in the git-ignored `packages/data/nexus/<clone>/`):
   `for p in aa ab ac ad ae af; do npm run nexus -w @roman-explorer/data -- get <clone>/.data-cache/levels-part-$p.tar; done`
   `N=packages/data/nexus; rm -rf $N/levels-new && mkdir $N/levels-new && for t in $N/<clone>/.data-cache/levels-part-*.tar; do tar -xf $t -C $N/levels-new; done && rsync -a --delete $N/levels-new/ .data-cache/levels/`
   Until the table is committed and synced, no session may run a dev server on the shared cache: it would rebuild sets against the old table.

Changing any value recorded in `GAIN_MEASURE_CONSTANTS` (the bins, `GAIN_MIN_SHARED` and `SKY_MATCH_STRIDE`) makes `measure-gains` refuse the old files: delete them first. The edge gates (`GAIN_MIN_LEVER`, `GAIN_MAX_CHI2`, `GAIN_MAX_LOG_RATIO`, `GAIN_BIN_FLOOR`) run in `solve-gains`, so they can be tuned locally on downloaded observations without measuring again.
