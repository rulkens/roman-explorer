"""Read-only access to the owner's Roman Research Nexus via the Jupyter REST API.

Credentials live only in the macOS Keychain (service `roman-nexus`): the
account field is the Nexus username, the password is a JupyterHub API token.
"""
import base64
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

BASE = os.environ.get("NEXUS_URL", "https://roman.science.stsci.edu").rstrip("/")
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "nexus"
HINT = ("No roman-nexus Keychain entry. In your own terminal run: "
        "security add-generic-password -s roman-nexus -a <nexus-username> -w")


def die(msg, code=1):
    print(msg, file=sys.stderr)
    sys.exit(code)


def keychain():
    def sec(*args):
        return subprocess.run(["security", "find-generic-password", "-s", "roman-nexus", *args],
                              capture_output=True, text=True)
    meta, pw = sec(), sec("-w")
    m = re.search(r'"acct"<blob>="([^"]*)"', meta.stdout)
    if meta.returncode or pw.returncode or not m or not pw.stdout.strip():
        die(HINT, 2)
    return m.group(1), pw.stdout.strip()


USER, TOKEN = None, None


def call(url):
    req = urllib.request.Request(url, headers={"Authorization": f"token {TOKEN}"})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.load(r)
    except urllib.error.HTTPError as e:
        # Never surface the body unredacted: some servers echo request headers.
        body = e.read(300).decode("utf-8", "replace").replace(TOKEN, "<redacted>")
        if e.code in (404, 503) and "/user/" in url:
            die("Server not reachable or not running. Start your server in the browser "
                "(or ask for a start command).")
        die(f"HTTP {e.code} for {urllib.parse.urlsplit(url).path}: {body}")
    except urllib.error.URLError as e:
        die(f"Network error: {e.reason}")


def contents(path, as_text=False):
    quoted = urllib.parse.quote(path.strip("/"))
    # Jupytext serves .md as a notebook unless the file type is asked for explicitly.
    extra = "&type=file&format=text" if as_text else ""
    return call(f"{BASE}/user/{urllib.parse.quote(USER)}/api/contents/{quoted}?content=1{extra}")


def check(path):
    if ".." in Path(path).parts:
        die("Refusing path containing '..'")


def get(path, dest=None):
    check(path)
    item = contents(path, as_text=Path(path).suffix in (".md", ".py", ".txt"))
    if item["type"] == "directory":
        die(f"{path} is a directory; use get-tree")
    out = Path(dest) if dest else DEFAULT_OUT / path.strip("/")
    out.parent.mkdir(parents=True, exist_ok=True)
    if item["format"] == "json":
        out.write_text(json.dumps(item["content"], indent=1))
    elif item["format"] == "base64":
        out.write_bytes(base64.b64decode(item["content"]))
    else:
        out.write_text(item["content"])
    print(out)


def get_tree(path):
    check(path)
    for e in contents(path)["content"]:
        (get_tree if e["type"] == "directory" else get)(e["path"])


def main():
    global USER, TOKEN
    a = sys.argv[1:]
    cmds = {"status": 0, "ls": 1, "get": (1, 2), "get-tree": 1}
    n = cmds.get(a[0]) if a else None
    if n is None or len(a) - 1 not in ((n,) if isinstance(n, int) else n):
        die("usage: nexus.py status | ls <path> | get <path> [dest] | get-tree <path>", 2)
    USER, TOKEN = keychain()
    if a[0] == "status":
        u = call(f"{BASE}/hub/api/user")
        print(f"user: {u['name']}\nserver running: {bool(u.get('servers'))}")
    elif a[0] == "ls":
        check(a[1])
        c = contents(a[1])
        for e in c["content"] if c["type"] == "directory" else [c]:
            print(e["type"], e["name"], e.get("size") if e.get("size") is not None else "-")
    elif a[0] == "get":
        get(*a[1:])
    else:
        get_tree(a[1])


main()
