---
name: update-cells
description: Fetch the latest Roman releases from MAST into the local inventory (packages/data/mast/inventory.jsonl) and report what is new. Use when the user types `/update-cells` (optionally `/update-cells --full`), or asks to "update the cell database", "fetch the latest Roman releases", "refresh the MAST inventory" or "get the new skycells".
---

# `/update-cells` — fetch what MAST added since the last run

`packages/data/scripts/mast_inventory.py` fetches every record MAST ingested after the newest
one held (by `ArchiveFileID`, re-ingests included) and merges it into `inventory.jsonl` by
`fileSetName`. It only fetches: the index, seed and previews stay for the owner to run.

## Steps

1. **Run in the main checkout**, whose inventory the dev server and builds read. From a
   worktree, the script would find no inventory there and fetch everything (~2 h). In the
   background (`run_in_background: true`); a few days of new data take under a minute:
   `cd "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")" && npm run update-cells`
2. **Report succinctly** from the printed block: rows added and the total, new file sets by
   category, new skycells, new programs, the time taken, and its `next:` line verbatim.
3. **Offer `--full`** in one line: a full refetch (`npm run update-cells -- --full`) replaces the
   file atomically and fills columns older rows lack; an estimated ~16 minutes (12 waves of 8 pages). Never run it
   unasked.

On failure, show the last stderr lines (each retry is logged with its offset). The old
inventory is untouched: the file is only replaced once every page has arrived.
