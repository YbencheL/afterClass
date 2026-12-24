import { useEffect, useMemo, useRef, useState } from 'react'
import { Compass, ExternalLink, Layers, Minus, Plus, RotateCcw } from 'lucide-react'
import type { Event } from '../types/event.types'
import {
  UM6P_CENTER,
  UM6P_LANDMARKS,
  clampCampusPoint,
  latLngToWorldPx,
  resolveEventCampusPosition,
  worldPxToLatLng,
  type CampusPoint,
} from '../utils/um6pCampus'
import { resolveImageUrl } from '../../../shared/utils/resolveImageUrl'

export type EventMapCluster = {
  id: string
  areaName: string
  lat: number
  lng: number
  events: Event[]
}

type BaseProps = {
  className?: string
}

type ExploreMapProps = BaseProps & {
  mode: 'explore'
  events: Event[]
  selectedClusterId: string | null
  onSelectCluster: (cluster: EventMapCluster) => void
}

type PickerMapProps = BaseProps & {
  mode: 'picker'
  selectedPoint: CampusPoint | null
  onPickPoint: (lat: number, lng: number) => void
}

type Um6pCampusMapProps = ExploreMapProps | PickerMapProps

type MapStyleMode = 'roadmap' | 'hybrid'

const MIN_ZOOM = 15
const MAX_ZOOM = 19
const DEFAULT_ZOOM = 16.4

function RedMapArrowPin({ active = false }: { active?: boolean }) {
  return (
    <span className="relative flex flex-col items-center">
      {active && (
        <span
          aria-hidden="true"
          className="absolute -bottom-1 size-5 rounded-full bg-rose-500/35 motion-safe:animate-ping"
        />
      )}
      <svg
        width="26"
        height="34"
        viewBox="0 0 26 34"
        fill="none"
        aria-hidden="true"
        className={`drop-shadow-[0_4px_7px_rgba(0,0,0,0.34)] transition-transform ${
          active ? 'scale-115' : 'group-hover:scale-110'
        }`}
      >
        <path
          d="M13 0C5.82 0 0 5.82 0 13C0 21.8 11.45 32.35 12.02 32.87C12.57 33.37 13.43 33.37 13.98 32.87C14.55 32.35 26 21.8 26 13C26 5.82 20.18 0 13 0Z"
          fill="#EA4335"
        />
        <circle cx="13" cy="12.5" r="4.8" fill="#FFFFFF" />
      </svg>
    </span>
  )
}

function MapTile({
  tx,
  ty,
  tz,
  styleMode,
  left,
  top,
  size,
}: {
  tx: number
  ty: number
  tz: number
  styleMode: MapStyleMode
  left: number
  top: number
  size: number
}) {
  const [sourceStage, setSourceStage] = useState<'google' | 'osm' | 'hidden'>('google')

  if (sourceStage === 'hidden') return null

  const server = Math.abs(tx + ty) % 4
  const lyrs = styleMode === 'hybrid' ? 'y' : 'm'
  const src =
    sourceStage === 'google'
      ? `https://mt${server}.google.com/vt/lyrs=${lyrs}&x=${tx}&y=${ty}&z=${tz}&hl=en`
      : `https://tile.openstreetmap.org/${tz}/${tx}/${ty}.png`

  return (
    <img
      src={src}
      alt=""
      draggable={false}
      onError={() => {
        setSourceStage((prev) => (prev === 'google' ? 'osm' : 'hidden'))
      }}
      style={{
        position: 'absolute',
        left,
        top,
        width: size,
        height: size,
        maxWidth: 'none',
      }}
      className="pointer-events-none select-none"
    />
  )
}

function buildClusters(events: Event[], zoom: number): EventMapCluster[] {
  const grouped = new Map<string, EventMapCluster>()
  // Snap cell size in world pixels so closely-placed pins automatically group when zoomed out.
  const cellPx = 46

  for (const event of events) {
    const pos = resolveEventCampusPosition(event.place, event.id)
    const world = latLngToWorldPx(pos.lat, pos.lng, zoom)
    const bucketKey = `${Math.round(world.x / cellPx)}:${Math.round(world.y / cellPx)}`
    const existing = grouped.get(bucketKey)

    if (existing) {
      const n = existing.events.length
      existing.lat = (existing.lat * n + pos.lat) / (n + 1)
      existing.lng = (existing.lng * n + pos.lng) / (n + 1)
      existing.events.push(event)
    } else {
      grouped.set(bucketKey, {
        id: bucketKey,
        areaName: pos.landmark.name,
        lat: pos.lat,
        lng: pos.lng,
        events: [event],
      })
    }
  }

  return Array.from(grouped.values())
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join('')
}

function clampZoom(next: number) {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(next * 100) / 100))
}

export default function Um6pCampusMap(props: Um6pCampusMapProps) {
  const { className = '' } = props
  const [zoom, setZoom] = useState(DEFAULT_ZOOM)
  const [center, setCenter] = useState<CampusPoint>(
    props.mode === 'picker' && props.selectedPoint
      ? clampCampusPoint(props.selectedPoint)
      : UM6P_CENTER,
  )
  const [styleMode, setStyleMode] = useState<MapStyleMode>('roadmap')
  const [isPanning, setIsPanning] = useState(false)
  const [viewportSize, setViewportSize] = useState({ width: 900, height: 540 })

  const viewportRef = useRef<HTMLDivElement>(null)
  const zoomRef = useRef(zoom)
  const centerRef = useRef(center)
  const panStartRef = useRef({
    clientX: 0,
    clientY: 0,
    startWorldX: 0,
    startWorldY: 0,
    moved: false,
  })

  useEffect(() => {
    zoomRef.current = zoom
  }, [zoom])

  useEffect(() => {
    centerRef.current = center
  }, [center])

  // Keep viewport dimensions synced on resize / modal animation.
  useEffect(() => {
    const el = viewportRef.current
    if (!el) return

    function updateSize() {
      if (!el) return
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height })
      }
    }

    updateSize()
    const observer = new ResizeObserver(updateSize)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Non-passive cursor-anchored scroll wheel zoom.
  useEffect(() => {
    const viewport = viewportRef.current
    if (!viewport) return

    function handleWheel(e: WheelEvent) {
      e.preventDefault()
      if (!viewportRef.current) return

      const currentZoom = zoomRef.current
      const currentCenter = centerRef.current
      const step = e.deltaY < 0 ? 0.35 : -0.35
      const nextZoom = clampZoom(currentZoom + step)
      if (nextZoom === currentZoom) return

      const rect = viewportRef.current.getBoundingClientRect()
      const offsetX = e.clientX - rect.left - rect.width / 2
      const offsetY = e.clientY - rect.top - rect.height / 2

      const centerWorld = latLngToWorldPx(currentCenter.lat, currentCenter.lng, currentZoom)
      const cursorLatLng = worldPxToLatLng(
        centerWorld.x + offsetX,
        centerWorld.y + offsetY,
        currentZoom,
      )
      const nextCursorWorld = latLngToWorldPx(cursorLatLng.lat, cursorLatLng.lng, nextZoom)
      const nextCenter = clampCampusPoint(
        worldPxToLatLng(nextCursorWorld.x - offsetX, nextCursorWorld.y - offsetY, nextZoom),
      )

      setZoom(nextZoom)
      setCenter(nextCenter)
    }

    viewport.addEventListener('wheel', handleWheel, { passive: false })
    return () => viewport.removeEventListener('wheel', handleWheel)
  }, [])

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return
    const target = e.target as HTMLElement
    if (props.mode === 'explore' && target.closest('[data-map-marker="true"]')) return

    e.currentTarget.setPointerCapture(e.pointerId)
    setIsPanning(true)
    const startWorld = latLngToWorldPx(center.lat, center.lng, zoom)
    panStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      startWorldX: startWorld.x,
      startWorldY: startWorld.y,
      moved: false,
    }
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isPanning) return
    const dx = e.clientX - panStartRef.current.clientX
    const dy = e.clientY - panStartRef.current.clientY
    if (Math.hypot(dx, dy) > 4) {
      panStartRef.current.moved = true
    }

    const nextCenter = clampCampusPoint(
      worldPxToLatLng(
        panStartRef.current.startWorldX - dx,
        panStartRef.current.startWorldY - dy,
        zoom,
      ),
    )
    setCenter(nextCenter)
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!isPanning) return
    setIsPanning(false)
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }

    if (props.mode === 'picker' && !panStartRef.current.moved && viewportRef.current) {
      const rect = viewportRef.current.getBoundingClientRect()
      const offsetX = e.clientX - rect.left - rect.width / 2
      const offsetY = e.clientY - rect.top - rect.height / 2
      const centerWorld = latLngToWorldPx(center.lat, center.lng, zoom)
      const picked = clampCampusPoint(
        worldPxToLatLng(centerWorld.x + offsetX, centerWorld.y + offsetY, zoom),
      )
      props.onPickPoint(picked.lat, picked.lng)
    }
  }

  function latLngToScreen(lat: number, lng: number) {
    const centerWorld = latLngToWorldPx(center.lat, center.lng, zoom)
    const ptWorld = latLngToWorldPx(lat, lng, zoom)
    return {
      x: viewportSize.width / 2 + (ptWorld.x - centerWorld.x),
      y: viewportSize.height / 2 + (ptWorld.y - centerWorld.y),
    }
  }

  // Tile grid covering the current viewport
  const tileZoom = Math.min(19, Math.max(15, Math.round(zoom)))
  const tileScale = Math.pow(2, zoom - tileZoom)
  const tileScreenSize = 256 * tileScale
  const centerTileWorld = latLngToWorldPx(center.lat, center.lng, tileZoom)
  const halfTileW = viewportSize.width / (2 * tileScale)
  const halfTileH = viewportSize.height / (2 * tileScale)

  const maxTileIdx = Math.pow(2, tileZoom) - 1
  const minTx = Math.max(0, Math.floor((centerTileWorld.x - halfTileW) / 256))
  const maxTx = Math.min(maxTileIdx, Math.floor((centerTileWorld.x + halfTileW) / 256))
  const minTy = Math.max(0, Math.floor((centerTileWorld.y - halfTileH) / 256))
  const maxTy = Math.min(maxTileIdx, Math.floor((centerTileWorld.y + halfTileH) / 256))

  const tiles: { tx: number; ty: number; left: number; top: number }[] = []
  for (let tx = minTx; tx <= maxTx; tx++) {
    for (let ty = minTy; ty <= maxTy; ty++) {
      tiles.push({
        tx,
        ty,
        left: viewportSize.width / 2 + (tx * 256 - centerTileWorld.x) * tileScale,
        top: viewportSize.height / 2 + (ty * 256 - centerTileWorld.y) * tileScale,
      })
    }
  }

  const exploreEvents = props.mode === 'explore' ? props.events : null
  const clusters = useMemo(
    () => (exploreEvents ? buildClusters(exploreEvents, zoom) : []),
    [exploreEvents, zoom],
  )

  return (
    <div
      className={`relative overflow-hidden rounded-3xl border border-ac-border bg-ac-surface select-none shadow-inner ${className}`}
    >
      {/* Top-left Google Maps UM6P badge */}
      <div className="pointer-events-none absolute top-3 left-3 z-30 flex items-center gap-2 rounded-full border border-ac-border bg-ac-surface-elevated/95 px-3.5 py-1.5 text-xs font-medium text-ac-text-strong shadow-md backdrop-blur-md">
        <Compass className="size-4 text-ac-primary-strong" aria-hidden="true" />
        <span>UM6P Benguerir · Google Maps</span>
        <span className="hidden text-ac-muted sm:inline">• Scroll to zoom, drag to move</span>
      </div>

      {/* Top-right Map/Satellite switcher & external Google Maps link */}
      <div className="absolute top-3 right-3 z-30 flex items-center gap-2">
        <div className="flex items-center rounded-full border border-ac-border bg-ac-surface-elevated/95 p-0.5 text-xs font-medium shadow-md backdrop-blur-md">
          <button
            type="button"
            onClick={() => setStyleMode('roadmap')}
            className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 transition-colors ${
              styleMode === 'roadmap'
                ? 'bg-ac-secondary text-ac-text-strong'
                : 'text-ac-muted hover:text-ac-text-strong'
            }`}
          >
            <Layers size={12} aria-hidden="true" />
            Map
          </button>
          <button
            type="button"
            onClick={() => setStyleMode('hybrid')}
            className={`cursor-pointer rounded-full px-2.5 py-1 transition-colors ${
              styleMode === 'hybrid'
                ? 'bg-ac-secondary text-ac-text-strong'
                : 'text-ac-muted hover:text-ac-text-strong'
            }`}
          >
            Satellite
          </button>
        </div>

        <a
          href={`https://www.google.com/maps/@${center.lat.toFixed(5)},${center.lng.toFixed(5)},${Math.round(zoom)}z`}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-1 rounded-full border border-ac-border bg-ac-surface-elevated/95 px-2.5 py-1.5 text-[11px] font-medium text-ac-primary-strong shadow-md backdrop-blur-md transition-colors hover:bg-ac-hover sm:inline-flex"
        >
          <span>Open in Maps</span>
          <ExternalLink size={11} aria-hidden="true" />
        </a>
      </div>

      {/* Interactive map canvas */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => {
          if (props.mode === 'explore') {
            const target = e.target as HTMLElement
            if (target.closest('[data-map-marker="true"]')) return
          }
          setZoom((z) => clampZoom(z + 0.6))
        }}
        className={`relative h-full w-full touch-none overflow-hidden ${
          isPanning
            ? 'cursor-grabbing'
            : props.mode === 'picker'
              ? 'cursor-crosshair'
              : 'cursor-grab'
        }`}
      >
        {/* Subtle fallback grid layer behind Google Maps tiles */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-60"
          style={{
            backgroundImage: 'radial-gradient(var(--color-ac-border-strong) 1px, transparent 1px)',
            backgroundSize: '24px 24px',
          }}
        />

        {/* Real Google Maps Tiles */}
        <div
          className={`pointer-events-none absolute inset-0 ${
            styleMode === 'roadmap' ? 'dark:brightness-[0.86] dark:contrast-[1.06]' : ''
          }`}
        >
          {tiles.map((tile) => (
            <MapTile
              key={`${styleMode}-${tileZoom}-${tile.tx}-${tile.ty}`}
              tx={tile.tx}
              ty={tile.ty}
              tz={tileZoom}
              styleMode={styleMode}
              left={tile.left}
              top={tile.top}
              size={Math.ceil(tileScreenSize) + 0.8}
            />
          ))}
        </div>

        {/* Soft accent brand tint over roadmap tiles so pins pop cleanly */}
        {styleMode === 'roadmap' && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-ac-primary/[0.06]"
          />
        )}

        {/* Campus landmark chips */}
        {zoom >= 15.6 &&
          UM6P_LANDMARKS.map((landmark) => {
            const pos = latLngToScreen(landmark.lat, landmark.lng)
            if (
              pos.x < -80 ||
              pos.x > viewportSize.width + 80 ||
              pos.y < -40 ||
              pos.y > viewportSize.height + 40
            ) {
              return null
            }

            if (props.mode === 'picker') {
              return (
                <button
                  key={landmark.id}
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={(e) => {
                    e.stopPropagation()
                    props.onPickPoint(landmark.lat, landmark.lng)
                  }}
                  style={{ left: pos.x, top: pos.y }}
                  className="absolute z-10 -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border border-ac-border bg-ac-surface-elevated/92 px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-ac-text-strong shadow-sm transition-colors hover:border-ac-primary-strong hover:bg-ac-secondary"
                >
                  {landmark.shortName}
                </button>
              )
            }

            return (
              <div
                key={landmark.id}
                style={{ left: pos.x, top: pos.y }}
                className="pointer-events-none absolute z-10 -translate-x-1/2 translate-y-2 rounded-full border border-ac-border bg-ac-surface-elevated/90 px-2 py-0.5 text-[10px] font-medium whitespace-nowrap text-ac-text shadow-xs backdrop-blur-xs"
              >
                {landmark.shortName}
              </div>
            )
          })}

        {/* Picker dropped pin */}
        {props.mode === 'picker' &&
          props.selectedPoint &&
          (() => {
            const pos = latLngToScreen(props.selectedPoint.lat, props.selectedPoint.lng)
            return (
              <div
                style={{ left: pos.x, top: pos.y }}
                className="pointer-events-none absolute z-25 -translate-x-1/2 -translate-y-full"
              >
                <RedMapArrowPin active />
              </div>
            )
          })()}

        {/* Explore mode event clusters & single pins */}
        {props.mode === 'explore' &&
          clusters.map((cluster) => {
            const pos = latLngToScreen(cluster.lat, cluster.lng)
            if (
              pos.x < -80 ||
              pos.x > viewportSize.width + 80 ||
              pos.y < -80 ||
              pos.y > viewportSize.height + 80
            ) {
              return null
            }

            const isSelected = props.selectedClusterId === cluster.id
            const leadEvent = cluster.events[0]
            const count = cluster.events.length
            const avatars =
              leadEvent.preview_members && leadEvent.preview_members.length > 0
                ? leadEvent.preview_members.slice(0, 2)
                : [
                    {
                      id: leadEvent.creator.id,
                      username: leadEvent.creator.username,
                      display_name: leadEvent.creator.display_name,
                      avatar_url: leadEvent.creator.avatar_url,
                    },
                  ]

            if (count > 1) {
              return (
                <button
                  key={cluster.id}
                  type="button"
                  data-map-marker="true"
                  onClick={() => props.onSelectCluster(cluster)}
                  aria-label={`${count} events near ${cluster.areaName}`}
                  style={{ left: pos.x, top: pos.y }}
                  className="group absolute z-20 flex -translate-x-1/2 -translate-y-full cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-ac-primary-strong"
                >
                  <div
                    className={`mb-1 flex items-center gap-1.5 rounded-full border px-2.5 py-1 shadow-lg transition-all ${
                      isSelected
                        ? 'scale-105 border-ac-primary-strong bg-ac-primary-strong text-ac-on-primary'
                        : 'border-ac-border bg-ac-surface-elevated/95 text-ac-text-strong group-hover:scale-105 group-hover:border-ac-primary-strong'
                    }`}
                  >
                    <div className="flex -space-x-1.5">
                      {avatars.map((member) =>
                        member.avatar_url ? (
                          <img
                            key={member.id}
                            src={resolveImageUrl(member.avatar_url)}
                            alt=""
                            className="size-6 rounded-full border border-ac-surface-elevated object-cover"
                          />
                        ) : (
                          <span
                            key={member.id}
                            className="grid size-6 place-items-center rounded-full border border-ac-surface-elevated bg-ac-secondary text-[9px] font-semibold text-ac-text-strong uppercase"
                          >
                            {getInitials(member.display_name || member.username)}
                          </span>
                        ),
                      )}
                    </div>
                    <span className="text-xs font-semibold">{count} events</span>
                  </div>
                  <RedMapArrowPin active={isSelected} />
                </button>
              )
            }

            return (
              <button
                key={cluster.id}
                type="button"
                data-map-marker="true"
                onClick={() => props.onSelectCluster(cluster)}
                aria-label={`${leadEvent.title} at ${leadEvent.place}`}
                style={{ left: pos.x, top: pos.y }}
                className="group absolute z-20 flex -translate-x-1/2 -translate-y-full cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-ac-primary-strong"
              >
                <div
                  className={`mb-1 flex items-center gap-1.5 rounded-full border px-1.5 py-1 shadow-lg transition-all ${
                    isSelected
                      ? 'scale-105 border-ac-primary-strong bg-ac-secondary'
                      : 'border-ac-border bg-ac-surface-elevated/95 group-hover:scale-105 group-hover:border-ac-primary'
                  }`}
                >
                  <div className="flex -space-x-1.5">
                    {avatars.map((member) =>
                      member.avatar_url ? (
                        <img
                          key={member.id}
                          src={resolveImageUrl(member.avatar_url)}
                          alt=""
                          className="size-6 rounded-full border border-ac-surface-elevated object-cover"
                        />
                      ) : (
                        <span
                          key={member.id}
                          className="grid size-6 place-items-center rounded-full border border-ac-surface-elevated bg-ac-secondary text-[9px] font-semibold text-ac-text-strong uppercase"
                        >
                          {getInitials(member.display_name || member.username)}
                        </span>
                      ),
                    )}
                  </div>
                  <span className="max-w-[115px] truncate pr-1.5 text-[11px] font-medium text-ac-text-strong">
                    {leadEvent.title}
                  </span>
                </div>
                <RedMapArrowPin active={isSelected} />
              </button>
            )
          })}
      </div>

      {/* Bottom-left zoom & recenter controls */}
      <div className="absolute bottom-3 left-3 z-30 flex items-center gap-1.5 rounded-full border border-ac-border bg-ac-surface-elevated/95 p-1 shadow-md backdrop-blur-md">
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z + 0.45))}
          aria-label="Zoom in map"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-ac-text-strong transition-colors hover:bg-ac-hover"
        >
          <Plus size={16} />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => clampZoom(z - 0.45))}
          aria-label="Zoom out map"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-ac-text-strong transition-colors hover:bg-ac-hover"
        >
          <Minus size={16} />
        </button>
        <span className="px-1 text-[11px] font-medium text-ac-muted tabular-nums">
          z{zoom.toFixed(1)}
        </span>
        <button
          type="button"
          onClick={() => {
            setZoom(DEFAULT_ZOOM)
            setCenter(
              props.mode === 'picker' && props.selectedPoint
                ? clampCampusPoint(props.selectedPoint)
                : UM6P_CENTER,
            )
          }}
          aria-label="Reset map view"
          className="grid size-8 cursor-pointer place-items-center rounded-full text-ac-text-strong transition-colors hover:bg-ac-hover"
        >
          <RotateCcw size={14} />
        </button>
      </div>
    </div>
  )
}
