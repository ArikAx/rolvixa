'use client'

import { useEffect, useMemo, useState } from 'react'
import dynamic from 'next/dynamic'
import { ChevronDown, ChevronUp, Map as MapIcon, Locate, Loader2 } from 'lucide-react'
import type { Application } from '@/types'
import { geocode } from '@/lib/geocode'
import { isActiveStatus, LEGEND_ENTRIES } from '@/lib/applicationStatusColors'
import type { MappedApplication } from './ApplicationMapInner'

// Leaflet touches `window` on import — load the inner map client-only.
const ApplicationMapInner = dynamic(() => import('./ApplicationMapInner'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center rounded-xl bg-muted/40">
      <Loader2 className="h-5 w-5 animate-spin text-muted-foreground" />
    </div>
  ),
})

interface Props {
  applications: Application[]
}

type ViewMode = 'all' | 'active'

export default function ApplicationMap({ applications }: Readonly<Props>) {
  const [expanded, setExpanded] = useState(true)
  const [mode, setMode] = useState<ViewMode>('all')
  const [fitTrigger, setFitTrigger] = useState(0)
  const [geocoded, setGeocoded] = useState<Record<string, { lat: number; lng: number } | null>>({})
  const [geocoding, setGeocoding] = useState(false)

  // Apps that already have coordinates in the DB
  const withCoords = useMemo<MappedApplication[]>(() => {
    return applications
      .filter((a) => typeof a.latitude === 'number' && typeof a.longitude === 'number')
      .map((a) => ({ ...a, latitude: a.latitude as number, longitude: a.longitude as number }))
  }, [applications])

  // Apps that have a textual location but no coords — will be geocoded lazily
  const needsGeocoding = useMemo(() => {
    return applications.filter(
      (a) =>
        a.location &&
        a.location.trim().length > 0 &&
        (a.latitude == null || a.longitude == null)
    )
  }, [applications])

  useEffect(() => {
    if (!expanded || needsGeocoding.length === 0) return
    let cancelled = false
    setGeocoding(true)
    ;(async () => {
      for (const app of needsGeocoding) {
        if (cancelled) return
        if (geocoded[app.id] !== undefined) continue
        const result = await geocode(app.location!)
        if (cancelled) return
        setGeocoded((prev) => ({ ...prev, [app.id]: result }))
      }
      if (!cancelled) setGeocoding(false)
    })()
    return () => { cancelled = true }
    // Intentionally omit `geocoded` to avoid re-running on each write
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expanded, needsGeocoding])

  // Merge db coords + lazily-geocoded results
  const allMapped = useMemo<MappedApplication[]>(() => {
    const merged: MappedApplication[] = [...withCoords]
    for (const app of needsGeocoding) {
      const g = geocoded[app.id]
      if (g) merged.push({ ...app, latitude: g.lat, longitude: g.lng })
    }
    return merged
  }, [withCoords, needsGeocoding, geocoded])

  const visible = useMemo(
    () => (mode === 'active' ? allMapped.filter((a) => isActiveStatus(a.status)) : allMapped),
    [allMapped, mode]
  )

  const missingLocationCount = applications.length - withCoords.length - needsGeocoding.length

  return (
    <div className="mb-5 rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      {/* Header */}
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center justify-between gap-3 px-5 py-4 text-left hover:bg-muted/30 transition"
      >
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent">
            <MapIcon className="h-5 w-5 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-foreground">Application Map</h3>
            <p className="text-xs text-muted-foreground truncate">
              See where your applications are located
              {visible.length > 0 && ` · ${visible.length} mapped`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {geocoding && (
            <span className="hidden sm:inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Loader2 className="h-3 w-3 animate-spin" /> Locating…
            </span>
          )}
          {expanded ? (
            <ChevronUp className="h-5 w-5 text-muted-foreground" />
          ) : (
            <ChevronDown className="h-5 w-5 text-muted-foreground" />
          )}
        </div>
      </button>

      {/* Body */}
      {expanded && (
        <div className="border-t border-border">
          {/* Controls */}
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-border bg-muted/20">
            {/* <div className="inline-flex rounded-xl border border-border bg-card p-0.5">
              <button
                onClick={() => setMode('all')}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                  mode === 'all' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                All
              </button>
              <button
                onClick={() => setMode('active')}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition ${
                  mode === 'active' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                Active only
              </button>
            </div> */}
            <button
              onClick={() => setFitTrigger((t) => t + 1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-1 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition"
              title="Fit all markers in view"
            >
              <Locate className="h-3.5 w-3.5" /> Fit all
            </button>

            {/* Legend */}
            <div className="ml-auto flex flex-wrap items-center gap-x-3 gap-y-1">
              {LEGEND_ENTRIES.map((e) => (
                <span key={e.label} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full ring-2 ring-white"
                    style={{ background: e.color, boxShadow: `0 0 0 1px ${e.color}` }}
                  />
                  {e.label}
                </span>
              ))}
            </div>
          </div>

          {/* Map */}
          <div className="relative px-5 py-4 z-0">
            <div className="relative h-[300px] w-full overflow-hidden rounded-xl border border-border bg-muted/30">
              {visible.length > 0 ? (
                <ApplicationMapInner applications={visible} fitTrigger={fitTrigger} />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-center px-6 ">
                  <div>
                    <MapIcon className="h-8 w-8 text-muted-foreground/50 mx-auto mb-2" />
                    <p className="text-sm font-medium text-foreground">No locations to show yet</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Add a <span className="font-medium">Location</span> to your applications (e.g. “תל אביב, אלנבי 10 ”) and they will appear here.
                    </p>
                  </div>
                </div>
              )}
            </div>
            {missingLocationCount > 0 && (
              <p className="mt-2 text-xs text-muted-foreground">
                {missingLocationCount} application{missingLocationCount === 1 ? '' : 's'} without a location — not shown on the map.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
