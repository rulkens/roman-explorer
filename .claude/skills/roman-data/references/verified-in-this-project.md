# Verified in this project (2026-12-12)

These facts come from roman-explorer's own recon against live MAST/S3, not from the notebooks. Where the two disagree, these win for L3 skycell coadds; re-check them if `calibration_software_version` moves past 1.2.0.

## Access

- **MAST search API:** `POST https://mast.stsci.edu/search/roman/api/v0.1/search`, body `{"target":[],"criteria":[],"limit":N,"offset":N,"select_cols":[...],"skip_count":bool}`. It pages through all public records: 918,870 on 2026-12-12. `criteria: [{"program":[1006]}]` did **not** filter. It fails CORS preflight, so the browser needs a proxy or a prebuilt index (`packages/data`).
- **Products:** `POST .../post_list_products {"dataset_ids":[fileSetName]}`. Download: `GET .../retrieve_product?product_name=<file>` → 307 → S3.
- **S3:** `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<file>`. It sends `Access-Control-Allow-Origin: *` and supports Range (206), so a browser reads it directly with no login.
- **Per L3 skycell product:** `_coadd.asdf` (148–503 MB), `_cat`, `_segm`, `_preview.png` (1080×1080 RGBA, stretched by MAST), `_thumb.png`, `_asn.json`.
- **Names:** `r01020_p_v04003001005001_142p27x59y40_f158` = program 1020, visit `v04003001005001`, skycell `142p27x59y40`, filter F158. There is one coadd per visit × skycell × filter.
- **Public data in Dec 2026:** commissioning programs 1006–1025. Most are star fields (LMC bar, SMC, Kepler field, standards). Program 1020 "Backgrounds" covers galaxy fields in all 7 imaging filters at ~800 s each (NGC 2862, NGC 7145, NGC 3213, IC 5128).

## L3 skycell coadd layout (`wfi_mosaic-2.1.0`, romancal 1.2.0)

- The YAML header runs 63–250 KB. Read until the first block magic `\xd3BLK`.
- `roman.data` = **block 0**: float32 5000×5000 (100 MB raw), compression `lz4`. On S3 it is 30 MB for shallow fields and 100 MB for deep ones (sky noise barely compresses).
- The lz4 block is chunked as `[u32 BE compressed length][lz4 block]…`, with ≈ 4 MB uncompressed per chunk. Chunks decode independently, so you can fetch only the chunks that hold the rows you need.
- Other blocks: context (uint32 [1,5000,5000]), err, weight, var_poisson, var_rnoise.
- **WCS:** `roman.meta.wcs` is `gwcs/fitswcs_imaging-1.0.0`, a plain TAN: `crpix`, `crval`, `cdelt` = 1.5277777e-5° (0.055″/px), `pc = [[-1,0],[0,1]]`, gnomonic. No distortion, so ~20 lines of JS cover it. The bounding box is −0.5…4999.5, so pixels are 0-based. Pin the crpix origin with an astropy reference value before you trust it.
- Neighbouring skycells share `crval` (one projection region) and differ only in `crpix`. A mosaic within a region is a pure copy at integer offsets.
- A skycell is ≈ 4.6′ square, and a 2.6′ galaxy (NGC 2862) can straddle 4 of them.
