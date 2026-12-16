"""Fetch the Roman records MAST added since the last run into packages/data/mast/inventory.jsonl.

`--full` refetches every record instead. Either way the file is replaced atomically, then
summary.txt is rewritten. Stdlib only, so it runs before the project has dependencies.
"""

import collections
import importlib.util
import json
import os
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from datetime import date, timedelta
from pathlib import Path

_spec = importlib.util.spec_from_file_location("constants", Path(__file__).with_suffix(".constants.py"))
constants = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(constants)


def fetch_page(conditions, offset):
    body = json.dumps({
        "target": [], "conditions": conditions, "limit": constants.PAGE_SIZE, "offset": offset,
        "select_cols": constants.COLUMNS, "sort_by": constants.SORT_BY, "skip_count": True,
    }).encode()
    request = urllib.request.Request(constants.SEARCH_URL, body, {"Content-Type": "application/json"})
    for attempt in range(constants.MAX_ATTEMPTS):
        try:
            with urllib.request.urlopen(request, timeout=constants.REQUEST_TIMEOUT_S) as response:
                return json.load(response)["results"]
        except Exception as error:  # throttling, server errors and network hiccups: back off and retry
            if isinstance(error, urllib.error.HTTPError) and error.code not in constants.RETRY_STATUSES:
                raise
            print(f"offset {offset}: {error}, retry {attempt + 1}", file=sys.stderr, flush=True)
            time.sleep(constants.BACKOFF_S * (attempt + 1))
    raise RuntimeError(f"giving up at offset {offset}")


def fetch_all(conditions):
    """Fetch waves of CONCURRENCY pages until a wave ends on a short page."""
    rows, offset, wave = [], 0, constants.CONCURRENCY * constants.PAGE_SIZE
    with ThreadPoolExecutor(constants.CONCURRENCY) as pool:
        while True:
            offsets = range(offset, offset + wave, constants.PAGE_SIZE)
            pages = list(pool.map(lambda page_offset: fetch_page(conditions, page_offset), offsets))
            rows += [row for page in pages for row in page]
            offset += wave
            print(f"{len(rows)} rows fetched", flush=True)
            if len(pages[-1]) < constants.PAGE_SIZE:
                return rows


def since(rows):
    latest = max(row["exposure_start_time"] or "" for row in rows)
    return (date.fromisoformat(latest[:10]) - timedelta(days=constants.SINCE_MARGIN_DAYS)).isoformat()


def merge(old, fetched):
    """One row per file set: a refetched one replaces its old row in place (MAST gives a re-ingested
    file set a new ArchiveFileID, so that is no key), new ones append."""
    return list({row["fileSetName"]: row for row in old + fetched}.values())


def report(old, rows, seconds):
    def skycells(rows):
        return {row["fileSetName"].split("_")[constants.FILE_SET_SKYCELL_FIELD]
                for row in rows if row["productLevel"] == constants.L3_PRODUCT_LEVEL}

    old_names = {row["fileSetName"] for row in old}
    by_category = collections.Counter(row["dataset_category"] for row in rows if row["fileSetName"] not in old_names)
    programs = sorted({row["program"] for row in rows} - {row["program"] for row in old})
    return "\n".join([
        f"+{by_category.total()} rows ({len(rows)} total) in {seconds:.0f} s",
        "new file sets: " + (", ".join(f"{category} {count}" for category, count in sorted(by_category.items())) or "none"),
        f"new skycells: {len(skycells(rows) - skycells(old))}",
        "new programs: " + (", ".join(map(str, programs)) or "none"),
        constants.NEXT_STEP,
    ])


def summarize(rows):
    pointings = collections.defaultdict(lambda: {"count": 0, "filters": set(), "categories": set()})
    for row in rows:
        key = (row["program"], row["program_title"], round(row["ra"] or 0), round(row["dec"] or 0))
        entry = pointings[key]
        entry["count"] += 1
        entry["filters"].add(row["optical_element"])
        entry["categories"].add(row["dataset_category"])
    lines = [f"{len(rows)} records\n", "count  program  ra  dec  categories  filters  title"]
    for (program, title, ra, dec), entry in sorted(pointings.items(), key=lambda item: -item[1]["count"]):
        lines.append(
            f"{entry['count']:7d}  {program}  {ra:4d} {dec:4d}  "
            f"{','.join(sorted(map(str, entry['categories'])))}  "
            f"{','.join(sorted(map(str, entry['filters'])))}  {title}"
        )
    return "\n".join(lines) + "\n"


def main():
    started = time.monotonic()
    full = "--full" in sys.argv[1:]
    constants.OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = constants.OUT_DIR / constants.INVENTORY_FILE
    old = [json.loads(line) for line in open(path)] if path.exists() else []
    after = None if full or not old else since(old)
    conditions = [{"exposure_start_time": ">" + after}] if after else []
    print(f"fetching {'exposures after ' + after if after else 'every record'}", flush=True)
    rows = merge([] if full else old, fetch_all(conditions))
    temp = path.with_name(path.name + ".tmp")
    with open(temp, "w") as out:
        out.writelines(json.dumps(row) + "\n" for row in rows)
    os.replace(temp, path)
    (constants.OUT_DIR / constants.SUMMARY_FILE).write_text(summarize(rows))
    print(report(old, rows, time.monotonic() - started))


if __name__ == "__main__":
    main()
