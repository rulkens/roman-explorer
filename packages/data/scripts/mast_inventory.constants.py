"""Constants of mast_inventory.py. A sibling file, not a package: the crawl runs under `python3 -I`, which keeps the script folder off sys.path."""

from pathlib import Path

SEARCH_URL = "https://mast.stsci.edu/search/roman/api/v0.1/search"
PAGE_SIZE = 10000
COLUMNS = [
    "fileSetName", "program", "program_title", "dataset_category", "productLevel",
    "optical_element", "ra", "dec", "exposure_start_time", "exposure_time",
    "investigator_name", "program_category", "program_subcategory",
]
OUT_DIR = Path(__file__).resolve().parent.parent / "mast"
INVENTORY_FILE = "inventory.jsonl"
SUMMARY_FILE = "summary.txt"
REQUEST_TIMEOUT_S = 300
MAX_ATTEMPTS = 5
BACKOFF_S = 10
# An explicit order, so parallel offset pages neither overlap nor skip; the default, ang_sep, ties for
# every row of a search without a target.
SORT_BY = ["ArchiveFileID"]
# MAST has no release or ingest date, so an update refetches every exposure from this many days before
# the newest one held: a late-ingested exposure from those days still arrives.
SINCE_MARGIN_DAYS = 2
# Pages in flight at once: one wave of 80,000 rows covers ~10 days of new data. A lone request costs
# ~30 s whatever its size, but MAST slows under parallel load (measured 2026-12-16: 45,000 rows took
# 74-95 s split 2, 3, 4, 8 or 16 ways), so more pages in flight buy little.
CONCURRENCY = 8
# HTTP statuses worth a retry with backoff; any other 4xx is our fault and fails the run.
RETRY_STATUSES = {429, 500, 502, 503, 504}
# Mirrors L3_PRODUCT_LEVEL and FILE_SET_SKYCELL_FIELD in src/skycells.constants.ts.
L3_PRODUCT_LEVEL = "3, 4"
FILE_SET_SKYCELL_FIELD = 3
NEXT_STEP = (
    "next: npm run build-index -w @roman-explorer/data && npm run seed; "
    "new coadds also need a Nexus preview run (build-previews, see packages/data/README.md)"
)
