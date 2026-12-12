# Grill Session: Product direction — 2026-12-12

Source: restart prompt + recon of public Roman data in MAST (commissioning programs 1006–1025, L3 skycell coadds on S3).

What roman-explorer is and what it builds first. The owner stopped the session at Q6 to build a simple version first; pipeline details wait until then.

---

## Q1: What is roman-explorer, first of all?

**The question:** Is this a personal tool that makes assets for skymap, a public site, or a library skymap imports? This decides hosting, how polished the UI must be, and who pays the download cost.

**Considerations:**
- **Option A (workbench → skymap assets):** local app; export WebP + placement JSON. Smallest. Matches how skymap ships famous galaxies (static WebP + `FamousCalibration`).
- **Option B (public explorer site):** anyone browses Roman data. Needs hosting and polish, and a download budget for strangers.
- **Option C (library inside skymap):** skymap reads S3 live. Puts 100 MB fetches inside a renderer tuned for small textures.

**Decision:** B, a public explorer site (recommended A).

## Q2: What is a visitor's main path?

**The question:** Galaxy gallery, sky browser over all fields, or a sky map leading into galaxy pages? This decides whether the data is ~1k galaxy images or every skycell.

**Considerations:**
- **Option A (galaxy gallery):** bounded data; matches the first goal.
- **Option B (sky browser, all fields):** pan and zoom over all Roman footprints, like ESASky.
- **Option C (sky map entry, galaxy pages deep):** both.

**Decision:** B, sky browser over all fields (recommended A).

## Q3: Where do the pixels come from?

**The question:** Precomputed pyramid, hybrid, or live S3 reads? Zoomed-out views need overview levels that raw coadds don't have.

**Considerations:**
- **Option A (precomputed pyramid on R2):** instant everywhere; about 75 GB for all skycells.
- **Option B (hybrid):** overviews on R2, deepest zoom live from S3.
- **Option C (all live):** no build; zoomed out is unusable (GBs per screen).

**Decision (owner, in their own words):** an overview tool showing the whole sky and which parts Roman imaged. From there, select areas, grab their data and build our own multi-filter composites, explorable and high quality, like NASA's [Roman first images](https://science.nasa.gov/mission/roman-space-telescope/first-images/). So: pixels only for chosen areas, not the whole sky.

**Later answer (owner):** precomputed tile pyramid on R2, as recommended, but a lot smaller for now: **1–2 GB max** in total, not ~75 GB. The pyramid covers chosen areas only.

## Q4: Who builds the composites?

**The question:** Owner-curated only, any visitor in their browser, or both?

**Considerations:**
- **Option A (owner curates):** hand-tuned quality; visitors fetch small tiles.
- **Option B (visitor builds):** each visitor pulls GBs from S3.
- **Option C (both):** curated set plus a visitor remix mode; needs per-filter tiles (~3× storage).

**Decision:** C, curated set + visitor remix (recommended A).

## Q5: How are composites tiled?

**The question:** Per-area deep-zoom pyramids on the skycell TAN grid, or one all-sky HiPS per filter?

**Considerations:**
- **Option A (per-area TAN pyramids):** skycells in one projection region share `crval` and differ only in `crpix`, so a mosaic is a pure copy with an exact WCS. Each composite is self-contained and placeable in skymap.
- **Option B (HiPS):** the astronomy standard, continuous all-sky map, renders in Aladin Lite. Every pixel is resampled into HEALPix.

**Decision:** A, per-area TAN pyramids (as recommended).

## Q6: How are per-filter remix tiles encoded?

**The question:** 8-bit with asinh baked in, or 16-bit re-stretchable?

**Considerations:**
- **Option A (8-bit, asinh baked per filter):** ~2 GB per filter for an 8-field mosaic; visitors recolour and re-level within the baked curve.
- **Option B (16-bit packed PNG):** full re-stretch; ~22 GB per filter; custom decode.

**Decision:** A (as recommended). The owner also said the questions had become too detailed: build something simple first, look at it, then design the data pipeline.
