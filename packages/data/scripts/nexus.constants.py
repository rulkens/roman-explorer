"""Constants of nexus.py. A sibling file, not a package: the script runs under `python3 -I`, which keeps the script folder off sys.path."""

import os
from pathlib import Path

BASE = os.environ.get("NEXUS_URL", "https://roman.science.stsci.edu").rstrip("/")
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "nexus"
KEYCHAIN_SERVICE = "roman-nexus"
HINT = ("No roman-nexus Keychain entry. In your own terminal run: "
        "security add-generic-password -s roman-nexus -a <nexus-username> -w")
REQUEST_TIMEOUT_S = 60
ERROR_BODY_BYTES = 300
SERVER_DOWN_CODES = (404, 503)
SERVER_DOWN_MESSAGE = ("Server not reachable or not running. Start your server in the browser "
                       "(or ask for a start command).")
USAGE = "usage: nexus.py status | ls <path> | get <path> [dest] | get-tree <path>"
