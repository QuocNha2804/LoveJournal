import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

export type PickImageResult =
  | { ok: true; uri: string }
  | { ok: false; reason: 'cancelled' | 'permission' | 'error' };

async function resizeWebDataUrl(dataUrl: string, maxWidth = 800, quality = 0.72): Promise<string> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return dataUrl;
  }
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => {
      if (img.width <= maxWidth) {
        resolve(dataUrl);
        return;
      }
      const scale = maxWidth / img.width;
      const canvas = document.createElement('canvas');
      canvas.width = maxWidth;
      canvas.height = Math.round(img.height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function processAsset(asset: ImagePicker.ImagePickerAsset): Promise<string> {
  if (asset.base64) {
    const mime = asset.mimeType || 'image/jpeg';
    const dataUrl = `data:${mime};base64,${asset.base64}`;
    if (Platform.OS === 'web') {
      return resizeWebDataUrl(dataUrl);
    }
    return dataUrl;
  }
  return asset.uri;
}

export async function pickImageFromGallery(): Promise<PickImageResult> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        return { ok: false, reason: 'permission' };
      }
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets?.length) {
      return { ok: false, reason: 'cancelled' };
    }
    const uri = await processAsset(result.assets[0]);
    return { ok: true, uri };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export async function takePhotoWithCamera(): Promise<PickImageResult> {
  try {
    if (Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        return { ok: false, reason: 'permission' };
      }
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.6,
      base64: true,
    });
    if (result.canceled || !result.assets?.length) {
      return { ok: false, reason: 'cancelled' };
    }
    const uri = await processAsset(result.assets[0]);
    return { ok: true, uri };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

export function isValidImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('data:image/')
  );
}
