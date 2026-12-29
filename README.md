# Roman Explorer

See what NASA's [Roman Space Telescope](https://science.nasa.gov/mission/roman-space-telescope/) has observed,
and look at it in colour, in your browser.

![The Orion Nebula in four Roman filters, with the filter chart and colour controls on the right](packages/docs/images/orion-mosaic.jpg)

Roman's data is public, but it arrives as thousands of large, single-filter science files. Roman Explorer puts
them on one sky map: pick a place, and it fetches the files, stitches them together and colours them on your GPU.

> **Status:** early, and local only. There is no hosted version yet; you run it on your own machine.

## Contents

[Goals](#goals) · [What you can do](#what-you-can-do) · [Install](#install) · [Using it](#using-it) ·
[Roman Research Nexus](#roman-research-nexus-optional) · [Privacy](#what-leaves-your-machine) ·
[Development](#development) · [Credits](#credits)

## Goals

- **Open to anyone.** A curious visitor can see where Roman has looked, without knowing the archive or its file formats.
- **Good colour from real data.** Mosaics are built from the calibrated science files, not from preview images,
  aiming for the quality of NASA's [first images](https://science.nasa.gov/mission/roman-space-telescope/first-images/).
- **Yours to remix.** Start from a preset, then change the filters, colours and tone, and save your own look.
- **Later: a public site,** with a curated set of areas ready to explore.

## What you can do

**Browse the whole sky.** Every patch Roman has imaged is marked, coloured by how many filters it was observed in.

![The whole sky with Roman's coverage marked, blue for one filter to yellow for eight](packages/docs/images/sky-overview.jpg)

**Colour an area.** Select a patch of sky, choose a preset, and tune filters, stretch, colour and detail live.
In a supported browser you can export the result for Photoshop, as 16-bit TIFFs or one layered PSB.

![The centre of the Milky Way through Roman, with dark dust lanes across dense star fields](packages/docs/images/galactic-centre.jpg)

**Read about the observing programs.** A companion site lists each program, what it pointed at and in which filters.

![The programs site: a sky map with one dot per observed field](packages/docs/images/programs-site.jpg)

## Install

You need:

- **Node.js 24 or newer** and **git**
- **Python 3**, for fetching the archive index (standard library only, nothing to `pip install`)
- **A browser with WebGPU**, such as a recent Chrome or Edge. Without it you still get the sky map, but no mosaics.
- About **2 GB of free disk space** to start with. Every area you open adds to a local cache.

### 1. Get the code

```bash
git clone https://github.com/rulkens/roman-explorer.git
cd roman-explorer
npm install
```

### 2. Build the index

This downloads the list of Roman observations from [MAST](https://mast.stsci.edu), NASA's archive, and turns it
into a local database. No account is needed.

```bash
npm run update-cells    # the first run fetches 900,000+ records (~550 MB) and is slow; later runs only fetch what is new
npm run build-index     # works out the sky coverage
npm run migrate         # creates the local database
npm run seed            # fills it
```

`update-cells` prints nothing for the first few minutes. That is normal.

### 3. Start it

Run these in two terminals, and leave both running:

```bash
npm run dev:api         # the index API, on port 8787
```

```bash
npm run dev             # the explorer
```

Open the address the second one prints, usually <http://localhost:5173>.

### Updating later

```bash
git pull && npm install
npm run update-cells && npm run build-index && npm run migrate && npm run seed
```

### If something goes wrong

| What you see | What to do |
| --- | --- |
| No coverage on the map | `npm run build-index` has not run, or failed. |
| Coverage shows, but selecting an area finds nothing | Check that `npm run dev:api` is running, and that `migrate` and `seed` have run. |
| Port 8787 is in use | Stop the other program; the explorer expects the API on that port. |
| The panel says WebGPU is missing | Use a recent Chrome or Edge, with hardware acceleration on. |
| A mosaic takes very long | Select a smaller area. See the next section. |

## Using it

1. **Find a place.** Search for an object (`Orion Nebula`, `M31`), or drag and scroll the map.
2. **Select.** Shift-drag draws an area. Shift-click adds or removes a single tile (a *skycell*).
3. **Choose a preset** in the panel on the right, and adjust from there.

**Start small.** The first time you open an area, its files are downloaded from the public archive and processed
on your machine. One skycell in three filters took about 80 seconds in a test, and the dev server used about
3.6 GB of memory. After that the area opens from the cache in `.data-cache/`.

The address bar follows the view, so these links work once the app is running:

| Object | Link |
| --- | --- |
| Orion Nebula | <http://localhost:5173/#ra=83.82&dec=-5.39&fov=1> |
| Galactic Centre | <http://localhost:5173/#ra=266.4&dec=-29.0&fov=1> |
| Fornax A | <http://localhost:5173/#ra=50.67&dec=-37.2&fov=1> |

Large mosaics like the ones pictured above need previews built in advance, for the regions listed in
[`regions.json`](packages/data/regions.json):

```bash
npm run build-previews -w @roman-explorer/data -- "Fornax A"
npm run build-index && npm run seed
```

Fornax A alone is about 500 files, a download of roughly 30 GB and a few hours of work on a laptop. The Nexus
does the same job much faster, because it sits next to the data.

To see the programs site, run `npm run dev -w @roman-explorer/website` and open the address it prints, followed by
`/programs/`.

## Roman Research Nexus (optional)

The [Roman Research Nexus](https://roman.science.stsci.edu) is a cloud JupyterLab service for Roman data, run by
the Space Telescope Science Institute (STScI), Roman's Science Operations Center for NASA. You don't need it to use
Roman Explorer. It helps when you want to process a large region: build it there, then download only the small result.

### 1. Get an account and start a server

1. Create a free MyST account, STScI's login, using the sign-up option at <https://roman.science.stsci.edu>.
2. Log in there. In the launcher choose your **individual account**, the **latest platform image** and a **Medium**
   server (8 CPUs, 64 GB), then **Start Server**.

You pay in credits, not money. An individual account starts with 30 and regains 1 a day. A Medium server uses about
0.5 an hour **for as long as it runs, busy or not**; storage and downloads also count. STScI documents
[servers](https://roman-docs.stsci.edu/data-handbook/roman-research-nexus/compute-resources) and
[credits](https://roman-docs.stsci.edu/data-handbook/roman-research-nexus/accounts-and-credit-allocations).

### 2. Build a region on the Nexus

Open a new notebook there and run these as cells. Use notebook cells, not a terminal: the Nexus can mistake a
background job in a terminal for an idle one and stop it.

```bash
%%bash
node -v        # must be 24 or newer
cd /tmp && git clone https://github.com/rulkens/roman-explorer.git && cd roman-explorer
npm ci
npm run update-cells
```

```bash
%%bash
cd /tmp/roman-explorer
for k in 0 1 2 3 4 5 6 7; do
  npm run build-previews -w @roman-explorer/data -- "Fornax A" --shard=$k/8 > build-$k.log 2>&1 &
done
wait
tail -n 1 build-*.log
tar -cf ~/roman-previews.tar -C .data-cache levels
ls -lh ~/roman-previews.tar
```

The work happens in `/tmp` to keep it out of your paid home storage; only the finished archive goes to your home
folder. Keep the archive under 3 GB. For more, build one region at a time.

### 3. Connect your machine

`npm run nexus` downloads files from your Nexus server. It is read-only, and **works on macOS only**, because it keeps
your token in the macOS Keychain. On other systems, download the archive from JupyterLab's file browser and
[skip to step 4](#4-use-the-result).

1. Open <https://roman.science.stsci.edu/hub/token>. Name the token, give it a short expiry, and limit its
   permissions to:

   ```
   access:servers!user read:servers!user
   ```

   Left empty, the token can do everything your account can, including deleting servers.

2. Save it in the Keychain. Run this in your own terminal, with your Nexus username filled in. It prompts for the
   token, so the token stays out of your shell history:

   ```bash
   security add-generic-password -s roman-nexus -a <nexus-username> -w
   ```

   To replace an expired token, first run `security delete-generic-password -s roman-nexus`.

3. Check the connection while your server is running:

   ```bash
   npm run nexus -w @roman-explorer/data -- status
   npm run nexus -w @roman-explorer/data -- ls /
   ```

4. Download the archive:

   ```bash
   npm run nexus -w @roman-explorer/data -- get roman-previews.tar
   ```

| Command | What it does |
| --- | --- |
| `status` | Shows your username and whether your server is running |
| `ls <path>` | Lists a folder |
| `get <path> [dest]` | Downloads a file, by default into `packages/data/nexus/` |
| `get-tree <path>` | Downloads a folder, one file at a time; for many files, `tar` them first |

**Treat the token like a password.** Never put it in a file, a commit, an issue or a chat. If it gets out, revoke it
on the same page.

### 4. Use the result

From the project folder on your machine, with the dev server stopped:

```bash
mkdir -p .data-cache
tar -xf packages/data/nexus/roman-previews.tar -C .data-cache    # or wherever you saved it
npm run build-index && npm run seed
```

### 5. Stop the server

In JupyterLab choose **File → Hub Control Panel** and stop your server, so it stops using credits. Delete
`roman-previews.tar` from your home folder too, once you have it.

The Nexus also measures the detector corrections every build uses; that runbook is in
[`packages/data/README.md`](packages/data/README.md#detector-gains-on-nexus).

## What leaves your machine

Roman Explorer has no accounts, analytics or server of its own. It contacts:

- **MAST and its public Amazon S3 bucket**, for the observation list and the science files
- **CDS in Strasbourg**, through Aladin Lite, for the background sky map and to look up the names you search for
- **The Nexus**, only when you run `npm run nexus`

Downloads, caches, saved looks and `.env` files are git-ignored, so they stay out of commits.

## Development

| Folder | What it holds |
| --- | --- |
| `packages/explorer` | The app: Vite, React, Redux Toolkit, redux-saga, WebGPU over [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/) |
| `packages/api` | The index API: a Cloudflare Worker on a D1 database, run locally |
| `packages/data` | The archive fetch, the index builder and the image pipeline |
| `packages/website` | The programs site, in Astro |
| `packages/shared` | Types, styles and components used by more than one package |
| `packages/docs` | Designs, plans, conventions and decisions |
| `tools` | Screenshot, GPU, seam and image-quality checks |

```bash
npm run typecheck
npm test
npm run test:py -w @roman-explorer/data
npm run build
npm run format:check
```

CI runs all five on every pull request that touches more than `packages/docs`.

To understand the why, read the [product direction](packages/docs/grill-sessions/product-direction-2026-12-12.md),
the [decision records](packages/docs/adrs/) and the [conventions](packages/docs/superpowers/conventions/).
[`CLAUDE.md`](CLAUDE.md) orients AI coding agents.

## Credits

- **Roman data:** NASA and STScI, from the Mikulski Archive for Space Telescopes (MAST). The mosaics pictured here
  are this project's own processing of it, not NASA releases.
- **Sky map:** [Aladin Lite](https://aladin.cds.unistra.fr/AladinLite/) and name lookup by CDS, Strasbourg;
  background from the Digitized Sky Survey (DSS2).
- **Constellation figures:** [d3-celestial](https://github.com/ofrohn/d3-celestial) by Olaf Frohn, BSD-3-Clause.
- **Typeface:** Sora, SIL Open Font License.

This is an independent project, not affiliated with or endorsed by NASA or STScI.
