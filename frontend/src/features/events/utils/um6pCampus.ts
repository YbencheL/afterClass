export type CampusPoint = {
  lat: number
  lng: number
}

export type CampusLandmark = {
  id: string
  name: string
  shortName: string
  address: string
  lat: number
  lng: number
  keywords: string[]
}

export const UM6P_CENTER: CampusPoint = {
  lat: 32.2186,
  lng: -7.9364,
}

export const UM6P_BOUNDS = {
  minLat: 32.208,
  maxLat: 32.229,
  minLng: -7.952,
  maxLng: -7.921,
}

export const UM6P_LANDMARKS: CampusLandmark[] = [
  {
    id: 'north-gate',
    name: 'North Gate',
    shortName: 'North Gate',
    address: 'North Gate, UM6P Benguerir',
    lat: 32.2214,
    lng: -7.9363,
    keywords: ['north gate', 'north', 'gate', 'entrance'],
  },
  {
    id: 'startgate',
    name: 'StartGate Innovation Hub',
    shortName: 'StartGate',
    address: 'StartGate Innovation Hub, UM6P Benguerir',
    lat: 32.2194,
    lng: -7.9383,
    keywords: ['startgate', 'startup', 'innovation', 'hub', 'pitch'],
  },
  {
    id: '1337-campus',
    name: '1337 Coding School',
    shortName: '1337 School',
    address: '1337 Coding School, UM6P Benguerir',
    lat: 32.2200,
    lng: -7.9399,
    keywords: ['1337', 'coding', 'code', 'tech', 'hackathon', 'cluster', 'lab'],
  },
  {
    id: 'auditorium',
    name: 'ABS & Auditorium',
    shortName: 'ABS & Auditorium',
    address: 'ABS & Auditorium, UM6P Benguerir',
    lat: 32.2196,
    lng: -7.9349,
    keywords: ['auditorium', 'abs', 'arts', 'music', 'cinema', 'theater', 'chess'],
  },
  {
    id: 'sports-complex',
    name: 'Sports Complex & Padel Courts',
    shortName: 'Padel & Sports',
    address: 'Sports Complex & Padel Courts, UM6P Benguerir',
    lat: 32.2191,
    lng: -7.9328,
    keywords: ['padel', 'paddel', 'tennis', 'basketball', 'gym', 'sport', 'fitness'],
  },
  {
    id: 'student-center',
    name: 'Student Center',
    shortName: 'Student Center',
    address: 'Student Center, UM6P Benguerir',
    lat: 32.2188,
    lng: -7.9368,
    keywords: ['student center', 'student', 'club', 'lounge', 'social', 'walk'],
  },
  {
    id: 'learning-center',
    name: 'Learning Center & Library',
    shortName: 'Learning Center',
    address: 'Learning Center & Library, UM6P Benguerir',
    lat: 32.2187,
    lng: -7.9355,
    keywords: ['learning', 'library', 'study', 'book', 'reading', 'education'],
  },
  {
    id: 'main-plaza',
    name: 'Main Campus Plaza',
    shortName: 'Main Plaza',
    address: 'Main Campus Plaza, UM6P Benguerir',
    lat: 32.2183,
    lng: -7.9361,
    keywords: ['plaza', 'campus', 'main', 'benguerir', 'um6p', 'central', 'pergola'],
  },
  {
    id: 'emines',
    name: 'EMINES School',
    shortName: 'EMINES',
    address: 'EMINES Building, UM6P Benguerir',
    lat: 32.2176,
    lng: -7.9349,
    keywords: ['emines', 'business', 'finance', 'management', 'conference'],
  },
  {
    id: 'football-field',
    name: 'Main Football Field & Track',
    shortName: 'Football & Track',
    address: 'Main Football Field & Track, UM6P Benguerir',
    lat: 32.2170,
    lng: -7.9326,
    keywords: [
      'soccer',
      'football',
      'main football',
      'field',
      'stadium',
      'running track',
      'track',
      'jog',
      'run',
    ],
  },
  {
    id: 'cafeteria',
    name: 'Campus Cafeteria & Coffee',
    shortName: 'Cafeteria',
    address: 'Cafeteria & Coffee Lounge, UM6P Benguerir',
    lat: 32.2175,
    lng: -7.9365,
    keywords: ['coffee', 'cafe', 'cafeteria', 'food', 'lunch', 'tea', 'restaurant', 'chat'],
  },
  {
    id: 'residences',
    name: 'Student Residences',
    shortName: 'Residences',
    address: 'Student Residences, UM6P Benguerir',
    lat: 32.2178,
    lng: -7.9389,
    keywords: ['residence', 'dorm', 'dorms', 'housing', 'building'],
  },
  {
    id: 'main-gate',
    name: 'UM6P Main Gate',
    shortName: 'Main Gate',
    address: 'UM6P Main Gate, Avenue Mohammed VI',
    lat: 32.2159,
    lng: -7.9395,
    keywords: ['main gate', 'avenue', 'mohammed vi', 'n9', 'south gate'],
  },
  {
    id: 'green-park',
    name: 'Green City Park',
    shortName: 'Green City Park',
    address: 'Green City Park, Benguerir',
    lat: 32.2158,
    lng: -7.9345,
    keywords: ['park', 'garden', 'green', 'outdoor', 'sunset', 'picnic', 'hike'],
  },
]

const PIN_STORAGE_KEY = 'afterclass_campus_gps_pins'

export function clampCampusPoint(point: CampusPoint): CampusPoint {
  return {
    lat: Math.min(UM6P_BOUNDS.maxLat, Math.max(UM6P_BOUNDS.minLat, point.lat)),
    lng: Math.min(UM6P_BOUNDS.maxLng, Math.max(UM6P_BOUNDS.minLng, point.lng)),
  }
}

export function latLngToWorldPx(lat: number, lng: number, zoom: number): { x: number; y: number } {
  const scale = 256 * Math.pow(2, zoom)
  const clampedLat = Math.max(-85.0511, Math.min(85.0511, lat))
  const sinLat = Math.sin((clampedLat * Math.PI) / 180)
  return {
    x: ((lng + 180) / 360) * scale,
    y: (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * scale,
  }
}

export function worldPxToLatLng(px: number, py: number, zoom: number): CampusPoint {
  const scale = 256 * Math.pow(2, zoom)
  const lng = (px / scale) * 360 - 180
  const n = Math.PI - (2 * Math.PI * py) / scale
  const lat = (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)))
  return { lat, lng }
}

function readStoredPins(): Record<string, CampusPoint> {
  try {
    const raw = window.localStorage.getItem(PIN_STORAGE_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw) as unknown
    if (!parsed || typeof parsed !== 'object') return {}
    return parsed as Record<string, CampusPoint>
  } catch {
    return {}
  }
}

export function savePinForAddress(address: string, lat: number, lng: number) {
  const key = address.trim().toLowerCase()
  if (!key) return
  try {
    const current = readStoredPins()
    current[key] = {
      lat: Math.round(lat * 1000000) / 1000000,
      lng: Math.round(lng * 1000000) / 1000000,
    }
    window.localStorage.setItem(PIN_STORAGE_KEY, JSON.stringify(current))
  } catch {
    // Ignore storage quota issues.
  }
}

function hashString(input: string): number {
  let hash = 0
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0
  }
  return Math.abs(hash)
}

export function resolveEventCampusPosition(
  place: string,
  eventId: string,
): { lat: number; lng: number; landmark: CampusLandmark } {
  const normalized = place.trim().toLowerCase()
  const stored = readStoredPins()[normalized]

  const matched =
    UM6P_LANDMARKS.find((landmark) => normalized.includes(landmark.address.toLowerCase())) ??
    UM6P_LANDMARKS.find((landmark) =>
      landmark.keywords.some((keyword) => normalized.includes(keyword)),
    ) ??
    UM6P_LANDMARKS[hashString(normalized || eventId) % UM6P_LANDMARKS.length]

  if (stored && typeof stored.lat === 'number' && typeof stored.lng === 'number') {
    const clamped = clampCampusPoint(stored)
    return {
      lat: clamped.lat,
      lng: clamped.lng,
      landmark: matched,
    }
  }

  return { lat: matched.lat, lng: matched.lng, landmark: matched }
}

function distanceMeters(a: CampusPoint, b: CampusPoint): number {
  const dLat = (b.lat - a.lat) * 111320
  const dLng = (b.lng - a.lng) * 111320 * Math.cos((a.lat * Math.PI) / 180)
  return Math.hypot(dLat, dLng)
}

export function resolveAddressFromPoint(lat: number, lng: number): {
  address: string
  landmark: CampusLandmark
} {
  let nearest = UM6P_LANDMARKS[0]
  let bestMeters = Infinity

  for (const landmark of UM6P_LANDMARKS) {
    const dist = distanceMeters({ lat, lng }, { lat: landmark.lat, lng: landmark.lng })
    if (dist < bestMeters) {
      bestMeters = dist
      nearest = landmark
    }
  }

  if (bestMeters <= 95) {
    return { address: nearest.address, landmark: nearest }
  }

  return {
    address: `Near ${nearest.name}, UM6P Benguerir`,
    landmark: nearest,
  }
}
