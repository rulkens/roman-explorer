"""Page through every public Roman record in MAST and summarize where Roman has pointed.

Writes packages/data/mast/inventory.jsonl (raw rows) and packages/data/mast/summary.txt.
Stdlib only, so it runs before the project has dependencies.
"""

import collections
import json
import sys
import time
import urllib.request
from pathlib import Path

SEARCH_URL = "https://mast.stsci.edu/search/roman/api/v0.1/search"
PAGE_SIZE = 5000
COLUMNS = [
    "fileSetName", "program", "program_title", "dataset_category", "productLevel",
    "optical_element", "ra", "dec", "exposure_start_time", "exposure_time",
]
OUT_DIR = Path(__file__).resolve().parent.parent / "mast"


def fetch_page(offset, count):
    body = json.dumps({
        "target": [], "criteria": [], "limit": PAGE_SIZE, "offset": offset,
        "select_cols": COLUMNS, "skip_count": not count,
    }).encode()
    request = urllib.request.Request(SEARCH_URL, body, {"Content-Type": "application/json"})
    for attempt in range(5):
        try:
            with urllib.request.urlopen(request, timeout=300) as response:
                return json.load(response)
        except Exception as error:  # network hiccups: back off and retry
            print(f"offset {offset}: {error}, retry {attempt + 1}", file=sys.stderr, flush=True)
            time.sleep(10 * (attempt + 1))
    raise RuntimeError(f"giving up at offset {offset}")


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


def resume_offset(path):
    """Keep only whole pages of complete rows from an earlier run; return where to continue."""
    if not path.exists():
        return 0
    lines = []
    with open(path) as existing:
        for line in existing:
            if not line.endswith("\n"):
                break
            lines.append(line)
    keep = len(lines) // PAGE_SIZE * PAGE_SIZE
    with open(path, "w") as out:
        out.writelines(lines[:keep])
    return keep


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / "inventory.jsonl"
    offset = resume_offset(path)
    print(f"resuming at {offset}", flush=True)
    total = None
    with open(path, "a") as out:
        while True:
            page = fetch_page(offset, count=total is None)
            total = total or page.get("totalResults")
            results = page["results"]
            for row in results:
                out.write(json.dumps(row) + "\n")
            offset += len(results)
            print(f"{offset}/{total}", flush=True)
            if len(results) < PAGE_SIZE:
                break
    with open(path) as existing:
        rows = [json.loads(line) for line in existing]
    summary = summarize(rows)
    (OUT_DIR / "summary.txt").write_text(summary)
    print(summary)


if __name__ == "__main__":
    main()
