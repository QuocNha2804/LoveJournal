import { generateId } from '@/utils/dateLove';
import { isSupabaseConfigured, supabase } from './supabase';

export const COUPLE_MEDIA_BUCKET = 'couple-media';
export const STORAGE_URI_PREFIX = 'storage://couple-media/';
const SIGNED_URL_TTL_SECONDS = 60 * 60 * 6; // 6 hours
const CACHE_BUFFER_MS = 60 * 1000;

const BASE64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

export function clearSignedUrlCache(): void {
  signedUrlCache.clear();
}

function decodeBase64ToUint8Array(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/=]/g, '');
  const len = clean.length;
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const byteLen = Math.floor((len * 3) / 4) - pad;
  const bytes = new Uint8Array(Math.max(0, byteLen));

  let buffer = 0;
  let bits = 0;
  let offset = 0;

  for (let i = 0; i < len; i++) {
    const ch = clean[i];
    if (ch === '=') break;
    const val = BASE64_CHARS.indexOf(ch);
    if (val === -1) continue;
    buffer = (buffer << 6) | val;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      if (offset < bytes.length) {
        bytes[offset++] = (buffer >> bits) & 0xff;
      }
    }
  }
  return bytes;
}

function extFromMime(mime: string): string {
  if (mime.includes('png')) return 'png';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('heic')) return 'heic';
  return 'jpg';
}

export function extractStoragePath(uri?: string | null): string | null {
  if (!uri) return null;
  const trimmed = uri.trim();
  if (trimmed.startsWith(STORAGE_URI_PREFIX)) {
    return trimmed.slice(STORAGE_URI_PREFIX.length);
  }
  const match = /\/storage\/v1\/object\/(?:public|sign)\/couple-media\/([^?]+)/.exec(trimmed);
  if (match && match[1]) {
    try {
      return decodeURIComponent(match[1]);
    } catch {
      return match[1];
    }
  }
  return null;
}

export function toCanonicalStorageUri(uri?: string | null): string | undefined {
  if (!uri) return undefined;
  const trimmed = uri.trim();
  if (!trimmed) return undefined;
  const path = extractStoragePath(trimmed);
  if (path) {
    return `${STORAGE_URI_PREFIX}${path}`;
  }
  return trimmed;
}

export async function resolveCoupleImageUrl(uri?: string | null): Promise<string | undefined> {
  if (!uri) return undefined;
  const trimmed = uri.trim();
  if (!trimmed) return undefined;

  const path = extractStoragePath(trimmed);
  if (!path) return trimmed;
  if (!isSupabaseConfigured) return undefined;

  const cached = signedUrlCache.get(path);
  if (cached && cached.expiresAt > Date.now() + CACHE_BUFFER_MS) {
    return cached.url;
  }

  try {
    const { data, error } = await supabase.storage
      .from(COUPLE_MEDIA_BUCKET)
      .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);

    if (error || !data?.signedUrl) {
      return undefined;
    }

    signedUrlCache.set(path, {
      url: data.signedUrl,
      expiresAt: Date.now() + SIGNED_URL_TTL_SECONDS * 1000,
    });
    return data.signedUrl;
  } catch {
    return undefined;
  }
}

export async function resolveCoupleImageUrlsBatch(
  uris: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  if (!isSupabaseConfigured) return result;

  const missingPaths = new Set<string>();
  const now = Date.now();

  for (const raw of uris) {
    const path = extractStoragePath(raw);
    if (!path) continue;
    const cached = signedUrlCache.get(path);
    if (cached && cached.expiresAt > now + CACHE_BUFFER_MS) {
      result.set(path, cached.url);
    } else {
      missingPaths.add(path);
    }
  }

  if (missingPaths.size === 0) return result;

  try {
    const pathsArray = Array.from(missingPaths);
    const { data, error } = await supabase.storage
      .from(COUPLE_MEDIA_BUCKET)
      .createSignedUrls(pathsArray, SIGNED_URL_TTL_SECONDS);

    if (error || !Array.isArray(data)) return result;

    const expiresAt = Date.now() + SIGNED_URL_TTL_SECONDS * 1000;
    for (const entry of data) {
      if (entry.path && entry.signedUrl) {
        signedUrlCache.set(entry.path, { url: entry.signedUrl, expiresAt });
        result.set(entry.path, entry.signedUrl);
      }
    }
  } catch {
    // Ignore transient signing errors; images fall back to placeholders
  }

  return result;
}

export interface UploadedImageRef {
  storageUri?: string;
  displayUrl?: string;
}

export async function uploadCoupleImage(
  coupleId: string,
  folder: 'avatars' | 'foods' | 'places' | 'notes',
  uri?: string
): Promise<UploadedImageRef> {
  if (!uri) return {};
  const canonical = toCanonicalStorageUri(uri);
  if (!canonical) return {};

  if (canonical.startsWith(STORAGE_URI_PREFIX)) {
    const displayUrl = await resolveCoupleImageUrl(canonical);
    return { storageUri: canonical, displayUrl };
  }

  if (canonical.startsWith('https://') || canonical.startsWith('http://')) {
    return { storageUri: canonical, displayUrl: canonical };
  }

  if (!isSupabaseConfigured || !coupleId) {
    return { storageUri: canonical, displayUrl: canonical };
  }

  try {
    let bytes: Uint8Array;
    let contentType = 'image/jpeg';

    if (canonical.startsWith('data:')) {
      const match = /^data:([^;]+);base64,(.+)$/i.exec(canonical);
      if (!match) return { storageUri: canonical, displayUrl: canonical };
      contentType = match[1] || 'image/jpeg';
      bytes = decodeBase64ToUint8Array(match[2]);
    } else if (
      canonical.startsWith('file://') ||
      canonical.startsWith('blob:') ||
      canonical.startsWith('content://')
    ) {
      const response = await fetch(canonical);
      const buffer = await response.arrayBuffer();
      bytes = new Uint8Array(buffer);
      contentType = response.headers.get('content-type') || 'image/jpeg';
    } else {
      return { storageUri: canonical, displayUrl: canonical };
    }

    const ext = extFromMime(contentType);
    const objectPath = `${coupleId}/${folder}/${generateId(folder)}.${ext}`;

    const { error } = await supabase.storage
      .from(COUPLE_MEDIA_BUCKET)
      .upload(objectPath, bytes, {
        contentType,
        upsert: true,
      });

    if (error) {
      return { storageUri: canonical, displayUrl: canonical };
    }

    const storageUri = `${STORAGE_URI_PREFIX}${objectPath}`;
    const displayUrl = await resolveCoupleImageUrl(storageUri);
    return { storageUri, displayUrl: displayUrl ?? canonical };
  } catch {
    return { storageUri: canonical, displayUrl: canonical };
  }
}
