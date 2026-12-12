import A from 'aladin-lite'
import type { AladinCatalog, AladinOverlay, AladinShape } from 'aladin-lite'
import type { Skycell } from '@roman-explorer/data/skycells/Skycell'
import type { SkyAdapter } from '../../@types/sky/SkyAdapter'
import type { SkyEvent } from '../../@types/sky/SkyEvent'
import {
  BACKDROP_SURVEY,
  CENTRE_CATALOG_PREFIX,
  CENTRE_SOURCE_SIZE,
  HIGHLIGHT_COLOR,
  HIGHLIGHT_LINE_WIDTH,
  HIGHLIGHT_OVERLAY_NAME,
  INITIAL_FOV_DEG,
  OUTLINE_LINE_WIDTH,
  OUTLINE_OVERLAY_PREFIX,
  POLYGON_MAX_FOV_DEG,
  SKY_PROJECTION,
} from './createSkyAdapter.constants'

// StrictMode mounts an effect twice on the same element; Aladin must be built into it once.
const adapters = new WeakMap<HTMLElement, Promise<SkyAdapter>>()

export function createSkyAdapter(host: HTMLElement): Promise<SkyAdapter> {
  let adapter = adapters.get(host)
  if (!adapter) {
    adapter = buildSkyAdapter(host)
    adapters.set(host, adapter)
  }
  return adapter
}

async function buildSkyAdapter(host: HTMLElement): Promise<SkyAdapter> {
  await A.init
  const aladin = A.aladin(host, {
    survey: BACKDROP_SURVEY,
    projection: SKY_PROJECTION,
    fov: INITIAL_FOV_DEG,
    showZoomControl: false,
    showLayersControl: false,
    showFullscreenControl: false,
    showSettingsControl: false,
    showShareControl: false,
    showContextMenu: false,
    showFrame: false,
    showStatusBar: false,
    showCooGridControl: false,
    showProjectionControl: false,
    showSimbadPointerControl: false,
    showCooLocation: false,
    showFov: false,
  })

  const listeners = new Set<(e: SkyEvent) => void>()
  const emit = (e: SkyEvent) => listeners.forEach((l) => l(e))
  const nameOf = new Map<AladinShape, string>()
  const outlineOverlays = new Map<string, AladinOverlay>()
  const centreCatalogs = new Map<string, AladinCatalog>()
  let currentFov = INITIAL_FOV_DEG

  function showDetail(fovDeg: number) {
    const polygonsShown = fovDeg <= POLYGON_MAX_FOV_DEG
    outlineOverlays.forEach((overlay) => (polygonsShown ? overlay.show() : overlay.hide()))
    centreCatalogs.forEach((catalog) => (polygonsShown ? catalog.hide() : catalog.show()))
  }
  aladin.on('zoomChanged', (fov) => {
    currentFov = fov
    showDetail(fov)
  })
  const highlight = A.graphicOverlay({ color: HIGHLIGHT_COLOR, lineWidth: HIGHLIGHT_LINE_WIDTH, name: HIGHLIGHT_OVERLAY_NAME })
  aladin.addOverlay(highlight)
  let highlightShapes: AladinShape[] = []

  aladin.on('footprintHovered', (shape) => emit({ kind: 'hover', skycell: nameOf.get(shape) ?? null }))
  aladin.on('objectHoveredStop', () => emit({ kind: 'hover', skycell: null }))
  aladin.on('footprintClicked', (shape) => emit({ kind: 'click', skycell: nameOf.get(shape) ?? null }))
  aladin.on('objectClicked', (object) => {
    if (object === null) emit({ kind: 'click', skycell: null })
  })

  // Skycells never straddle RA 0/360 in the built index, so a plain mean of the corners is the centre.
  function centreOf(cell: Skycell): [number, number] {
    const n = cell.corners.length
    return [cell.corners.reduce((a, c) => a + c[0], 0) / n, cell.corners.reduce((a, c) => a + c[1], 0) / n]
  }

  function shapeFor(cell: Skycell, color: string, lineWidth: number): AladinShape {
    const shape = A.polygon(cell.corners, { color, hoverColor: color, lineWidth })
    nameOf.set(shape, cell.name)
    return shape
  }

  return {
    drawOutlines(skycells, colorOf) {
      outlineOverlays.forEach((overlay) => overlay.removeAll())
      centreCatalogs.forEach((catalog) => catalog.removeAll())
      nameOf.clear()
      const byColor = new Map<string, Skycell[]>()
      for (const cell of skycells) {
        const color = colorOf(cell)
        byColor.set(color, [...(byColor.get(color) ?? []), cell])
      }
      for (const [color, cells] of byColor) {
        let overlay = outlineOverlays.get(color)
        let catalog = centreCatalogs.get(color)
        if (!overlay || !catalog) {
          overlay = A.graphicOverlay({ color, lineWidth: OUTLINE_LINE_WIDTH, name: `${OUTLINE_OVERLAY_PREFIX}-${color}` })
          catalog = A.catalog({ name: `${CENTRE_CATALOG_PREFIX}-${color}`, color, sourceSize: CENTRE_SOURCE_SIZE, shape: 'square' })
          outlineOverlays.set(color, overlay)
          centreCatalogs.set(color, catalog)
          aladin.addOverlay(overlay)
          aladin.addCatalog(catalog)
        }
        overlay.addFootprints(cells.map((cell) => shapeFor(cell, color, OUTLINE_LINE_WIDTH)))
        catalog.addSources(cells.map((cell) => A.source(...centreOf(cell))))
      }
      showDetail(currentFov)
    },
    setHighlight(skycells) {
      highlight.removeAll()
      highlightShapes.forEach((s) => nameOf.delete(s))
      highlightShapes = skycells.map((cell) => shapeFor(cell, HIGHLIGHT_COLOR, HIGHLIGHT_LINE_WIDTH))
      highlight.addFootprints(highlightShapes)
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}
