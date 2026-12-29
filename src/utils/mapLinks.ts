import { Linking, Platform } from 'react-native';

export interface GeocodeResult {
  displayName: string;
  lat: number;
  lng: number;
}

export function getGoogleMapsDirectionsUrl(place: {
  lat?: number;
  lng?: number;
  address?: string;
  name: string;
}): string {
  if (typeof place.lat === 'number' && typeof place.lng === 'number') {
    return `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;
  }
  const dest = encodeURIComponent(place.address || place.name);
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}`;
}

export async function openGoogleMapsDirections(place: {
  lat?: number;
  lng?: number;
  address?: string;
  name: string;
}): Promise<void> {
  const url = getGoogleMapsDirectionsUrl(place);
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const opened = window.open(url, '_blank', 'noopener,noreferrer');
    if (!opened && typeof document !== 'undefined') {
      const a = document.createElement('a');
      a.href = url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
    return;
  }
  try {
    await Linking.openURL(url);
  } catch {
    // Ignore if browser/OS cannot open
  }
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: {
    name?: string;
    street?: string;
    housenumber?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    country?: string;
  };
}

function formatPhotonLabel(p?: PhotonFeature['properties']): string {
  if (!p) return '';
  const streetPart = [p.housenumber, p.street].filter(Boolean).join(' ');
  const parts = [p.name, streetPart, p.district, p.city || p.county || p.state, p.country].filter(
    (v): v is string => typeof v === 'string' && v.trim().length > 0
  );
  // Deduplicate adjacent identical segments
  const unique: string[] = [];
  for (const part of parts) {
    if (!unique.some((u) => u.toLowerCase() === part.toLowerCase())) {
      unique.push(part);
    }
  }
  return unique.join(', ');
}

export async function searchAddressNominatim(query: string): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];

  // Primary: Photon (fast, CORS-friendly, works reliably on Web & Mobile, biased to Vietnam)
  try {
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(
      q
    )}&limit=6&lat=16.0&lon=106.0`;
    const res = await fetch(photonUrl);
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const results = (data.features ?? [])
        .map((f) => {
          const coords = f.geometry?.coordinates;
          const displayName = formatPhotonLabel(f.properties);
          if (!coords || coords.length < 2 || !displayName) return null;
          return {
            displayName,
            lat: Number(coords[1]),
            lng: Number(coords[0]),
          };
        })
        .filter((x): x is GeocodeResult => x !== null && !Number.isNaN(x.lat) && !Number.isNaN(x.lng));
      if (results.length > 0) return results;
    }
  } catch {
    // Fall back to Nominatim below
  }

  // Fallback: OpenStreetMap Nominatim
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      q
    )}&limit=5&addressdetails=1&countrycodes=vn`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'vi,en' },
    });
    if (!res.ok) return [];
    const data = (await res.json()) as {
      display_name: string;
      lat: string;
      lon: string;
    }[];
    return data.map((item) => ({
      displayName: item.display_name,
      lat: Number(item.lat),
      lng: Number(item.lon),
    }));
  } catch {
    return [];
  }
}

export async function reverseGeocodeNominatim(
  lat: number,
  lng: number
): Promise<string | null> {
  try {
    const photonUrl = `https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`;
    const res = await fetch(photonUrl);
    if (res.ok) {
      const data = (await res.json()) as { features?: PhotonFeature[] };
      const label = formatPhotonLabel(data.features?.[0]?.properties);
      if (label) return label;
    }
  } catch {
    // Fall back to Nominatim below
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`;
    const res = await fetch(url, {
      headers: { 'Accept-Language': 'vi,en' },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { display_name?: string };
    return data.display_name || null;
  } catch {
    return null;
  }
}
