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
