# Shot: screenshot of the running explorer

`npm run shot` opens the app in headless Chromium on the real GPU, waits until the app has
settled, writes a JPEG (or PNG) and prints its absolute path on stdout. Everything else goes to
stderr; exit 1 if the page did not settle, the coverage file failed to load, the server is not the
explorer (the page title is checked) or the shot failed.

```bash
npm run shot -- --url 'http://[::1]:5183'                                 # whole sky
npm run shot -- --url 'http://[::1]:5183' 'ra=141.18&dec=26.75&fov=0.5'   # NGC 2862, 0.5 deg across
npm run shot -- --url http://localhost:5176 --out /tmp/a.png
```

The optional link is a view hash (`ra`, `dec`, `fov` in degrees, optional `rot` for the view rotation, `#` optional); the same
`#ra=…&dec=…&fov=…` works in the browser, applied at startup and followed on `hashchange` by `hashChangeSaga`, and kept current as the view settles by `writeViewHashSaga`.

| flag        | default                 | meaning                                  |
| ----------- | ----------------------- | ---------------------------------------- |
| `--url`     | required                | Running server to shoot; never started.  |
| `--out`     | `shots/shot-<time>.jpg` | Output file (`.png` implies PNG).        |
| `--size`    | `1728x1000`             | Viewport, CSS pixels.                    |
| `--dpr`     | `2`                     | Device pixel ratio; image is size x dpr. |
| `--png`     | off                     | PNG instead of JPEG (quality 90).        |
| `--timeout` | `60`                    | Seconds to wait for the page to settle.  |

## GPU

Launched with `--use-angle=metal --enable-gpu --ignore-gpu-blocklist`. The WebGL
`UNMASKED_RENDERER_WEBGL` string is logged to stderr, and a SwiftShader / llvmpipe / software
renderer fails the run: a software-drawn sky is not what a visitor sees.

## Settled

The tool polls `window.__romanExplorer.isSettled()`: sky ready, view skycells fetched (or not
needed), coverage layer drawn. It is derived from the store by `selectSettled`, so nothing mirrors
it. Aladin has no "tiles loaded" signal, so a fixed `TILE_GRACE_MS` follows for the backdrop.
The server must run a build that has the hook; an older one times out.
