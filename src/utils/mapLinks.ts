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

export async function searchAddressNominatim(query: string): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(
      q
    )}&limit=5&addressdetails=1`;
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
