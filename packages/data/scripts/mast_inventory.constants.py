"""Constants of mast_inventory.py. A sibling file, not a package: the crawl runs under `python3 -I`, which keeps the script folder off sys.path."""

from pathlib import Path

SEARCH_URL = "https://mast.stsci.edu/search/roman/api/v0.1/search"
PAGE_SIZE = 5000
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
