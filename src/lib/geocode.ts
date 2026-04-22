/**
 * Lightweight client-side geocoding via Nominatim (OpenStreetMap).
 *
 * Results are cached in localStorage keyed by the normalized query string,
 * so we avoid hitting the public API on every page load.
 *
 * Nominatim usage policy requires <=1 request/second — we serialize calls
 * through a promise chain to respect that.
 */

export interface GeoPoint {
  lat: number
  lng: number
}

const CACHE_KEY = 'rolvixa.geocode.v1'
const NEG_TTL_MS = 7 * 24 * 60 * 60 * 1000 // remember "not found" for a week

type CacheEntry = { lat: number; lng: number } | { notFound: true; ts: number }
type Cache = Record<string, CacheEntry>

function readCache(): Cache {
  if (typeof window === 'undefined') return {}
  try {
    const raw = window.localStorage.getItem(CACHE_KEY)
    return raw ? JSON.parse(raw) as Cache : {}
  } catch { return {} }
}

function writeCache(cache: Cache) {
  if (typeof window === 'undefined') return
  try { window.localStorage.setItem(CACHE_KEY, JSON.stringify(cache)) } catch { /* quota */ }
}

function normalize(q: string): string {
  return q.trim().toLowerCase().replace(/\s+/g, ' ')
}

// Serialize requests to respect Nominatim's 1 req/sec rate limit
let queue: Promise<unknown> = Promise.resolve()
function throttle<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(() => fn())
  queue = next.then(() => new Promise((r) => setTimeout(r, 1100))).catch(() => undefined)
  return next
}

async function fetchFromNominatim(query: string): Promise<GeoPoint | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`
  const res = await fetch(url, { headers: { 'Accept': 'application/json' } })
  if (!res.ok) return null
  const data = await res.json() as Array<{ lat: string; lon: string }>
  if (!data?.length) return null
  const lat = parseFloat(data[0].lat)
  const lng = parseFloat(data[0].lon)
  if (Number.isNaN(lat) || Number.isNaN(lng)) return null
  return { lat, lng }
}

/**
 * @description Geocodes a free-text location string to lat/lng via Nominatim, with localStorage caching and 1 req/sec throttling.
 * @param {string} query - Free-text location (e.g. "Berlin, Germany").
 * @returns {Promise<GeoPoint | null>} The matching coordinates, or `null` when the query is empty or no result was found.
 */
export async function geocode(query: string): Promise<GeoPoint | null> {
  const key = normalize(query)
  if (!key) return null

  const cache = readCache()
  const hit = cache[key]
  if (hit) {
    if ('lat' in hit) return { lat: hit.lat, lng: hit.lng }
    if (Date.now() - hit.ts < NEG_TTL_MS) return null
  }

  const result = await throttle(() => fetchFromNominatim(key))
  const fresh = readCache()
  if (result) {
    fresh[key] = { lat: result.lat, lng: result.lng }
  } else {
    fresh[key] = { notFound: true, ts: Date.now() }
  }
  writeCache(fresh)
  return result
}
