"""Knobs of the press bench's registration, region masks and measures (tuned on Orion and Fornax A)."""

MAD_SIGMA = 1.4826
# Reported OKLab L and ab are scaled by this, so a number reads as percent of L's range.
REPORT_SCALE = 100

# Stars: peaks of a difference of Gaussians of L (sigmas, px), above STAR_SIGMAS robust sigmas, one per window.
# Without the 1.5 px blur Fornax A's grainy render matched 14 of 800 stars; with it, 941 of 1500 within 1 px.
STAR_DOG_PX = (1.5, 4.0)
STAR_SIGMAS = 6.0
STAR_WINDOW_PX = 7
REGISTER_STARS = 1500
MASK_STARS = 4000
# A star's core: the pixels of its high-pass peak above half its height, as a disc; px.
CORE_RADIUS_PX = (1.0, 8.0)
CORE_WINDOW_PX = 9
RING_RADII = (1.0, 3.0)

# ICP: pair tolerances (px), shrinking from the identity (the frame is placed from AVM, so within a few px); an affine until enough pairs for the order-2 polynomial (AIT vs TAN).
ICP_TOLERANCES = (8, 5, 3, 2, 2, 2)
ICP_POLY_FROM_TOL = 3
ICP_POLY_MIN_PAIRS = 30
ICP_MIN_PAIRS = 6
ICP_TRIM = 0.2
RESIDUAL_MAX_PX = 1.5

# Regions, on the registered reference's L.
NEBULA_SMOOTH_PX = 4
NEBULA_PERCENTILE = 70
BACKGROUND_PERCENTILE = 20
DUST_MEDIAN_PX = 64
DUST_MAD_K = 1.5
ENVELOPE_SMOOTH_PX = 32
ENVELOPE_PERCENTILE = 50
# A region with fewer pixels than this is not measured.
MIN_REGION_PX = 200
# The local median and MAD run on an image binned by this: a 64 px median at full size costs minutes.
DUST_BIN = 4

NOISE_SIGMA_PX = 2
BANDS = {'local 1-2 px': (1, 2), 'local 4-8 px': (4, 8), 'global 16-32 px': (16, 32)}
TONE_PERCENTILES = (5, 50, 95)
# Hue is compared only where both chromas exceed this (OKLab, unscaled): grey has no hue.
HUE_MIN_CHROMA = 0.02
PLANE_CLIP_SIGMAS = 3
PLANE_ITERATIONS = 3

# Report images.
CROP_PX = 256
CROP_ZOOM = 2
DIFF_FULL_SCALE = 0.15
CAST_SMOOTH_PX = 48
CAST_GAIN = 4
MASK_COLOURS = {
    'stars': (255, 255, 255),
    'rings': (255, 200, 0),
    'dust': (200, 60, 0),
    'nebula': (0, 160, 255),
    'background': (60, 60, 60),
}

# OKLab (Ottosson 2020): linear sRGB to LMS, then cube-rooted LMS to Lab.
OKLAB_M1 = ((0.4122214708, 0.5363325363, 0.0514459929),
            (0.2119034982, 0.6806995451, 0.1073969566),
            (0.0883024619, 0.2817188376, 0.6299787005))
OKLAB_M2 = ((0.2104542553, 0.7936177850, -0.0040720468),
            (1.9779984951, -2.4285922050, 0.4505937099),
            (0.0259040371, 0.7827717662, -0.8086757660))
