'use client'

/**
 * Inner Leaflet map — dynamically imported with ssr:false by ApplicationMap.
 * Never import this directly from a server component.
 */

import { useEffect, useMemo, useRef } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { Application } from '@/types'
import { colorForStatus } from '@/lib/applicationStatusColors'

export interface MappedApplication extends Application {
  latitude: number
  longitude: number
}

interface Props {
  applications: MappedApplication[]
  fitTrigger: number
}

function buildIcon(status: string): L.DivIcon {
  const { bg, ring } = colorForStatus(status)
  const html = `<span style="
    display:block;
    width:16px;
    height:16px;
    border-radius:9999px;
    background:${bg};
    box-shadow:0 0 0 2px #fff, 0 0 0 3px ${ring}, 0 2px 6px rgba(0,0,0,0.25);
  "></span>`
  return L.divIcon({
    html,
    className: 'rolvixa-map-marker',
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  })
}

function FitBounds({ points, trigger }: Readonly<{ points: Array<[number, number]>; trigger: number }>) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 0) return
    if (points.length === 1) {
      map.setView(points[0], 8, { animate: true })
      return
    }
    const bounds = L.latLngBounds(points)
    map.fitBounds(bounds, { padding: [40, 40], maxZoom: 11 })
    // trigger is intentionally in deps to allow manual re-fit
  }, [map, points, trigger])
  return null
}

function fmtDate(s: string | null): string {
  if (!s) return '—'
  return new Date(s).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
}

export default function ApplicationMapInner({ applications, fitTrigger }: Readonly<Props>) {
  const iconCache = useRef<Record<string, L.DivIcon>>({})

  const points = useMemo<Array<[number, number]>>(
    () => applications.map((a) => [a.latitude, a.longitude]),
    [applications]
  )

  const center: [number, number] = points[0] ?? [20, 0]
  const zoom = points.length ? 4 : 2

  function iconFor(status: string) {
    if (!iconCache.current[status]) {
      iconCache.current[status] = buildIcon(status)
    }
    return iconCache.current[status]
  }

  return (
    <MapContainer
      center={center}
      zoom={zoom}
      scrollWheelZoom
      className="h-full w-full rounded-xl"
      worldCopyJump
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds points={points} trigger={fitTrigger} />
      {applications.map((a) => (
        <Marker
          key={a.id}
          position={[a.latitude, a.longitude]}
          icon={iconFor(a.status)}
        >
          <Popup>
            <div className="text-xs leading-relaxed">
              <p className="text-sm font-semibold text-slate-900">{a.companyName}</p>
              <p className="text-slate-700">{a.jobTitle}</p>
              {a.location && <p className="mt-1 text-slate-500">📍 {a.location}</p>}
              <p className="mt-1">
                <span
                  className="inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                  style={{ background: colorForStatus(a.status).bg }}
                >
                  {a.status}
                </span>
              </p>
              <p className="mt-1 text-slate-500">Applied: {fmtDate(a.applicationDate)}</p>
              {a.cv?.name && <p className="text-slate-500">CV: {a.cv.name}</p>}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  )
}
