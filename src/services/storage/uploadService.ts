import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/src/services/firebase/config';
import { formatFirebaseError } from '@/src/services/firebase/errors';
import { makeId } from '@/src/services/firebase/firestoreService';

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface UploadedImageItem {
  imageId: string;
  propertyId: string;
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  isCover: boolean;
  sortOrder: number;
}

class BackendUploadError extends Error {}

function resolveMimeType(file: File): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const rawType = (file.type || '').toLowerCase().trim();
  if (rawType && ALLOWED_TYPES.has(rawType)) {
    return rawType === 'image/jpg' ? 'image/jpeg' : (rawType as 'image/jpeg' | 'image/png' | 'image/webp');
  }
  const lowerName = (file.name || '').toLowerCase();
  if (lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg')) return 'image/jpeg';
  if (lowerName.endsWith('.png')) return 'image/png';
  if (lowerName.endsWith('.webp')) return 'image/webp';
  return null;
}

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });
}

function dataUrlToBlob(dataUrl: string, mimeType: string): Blob {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

async function compressImageIfNeeded(
  file: File,
  resolvedMime: 'image/jpeg' | 'image/png' | 'image/webp'
): Promise<{
  base64Data: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}> {
  const rawBase64 = await readFileAsBase64(file);
  if (file.size <= 800 * 1024) {
    return { base64Data: rawBase64, mimeType: resolvedMime };
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        const scale = Math.min(maxDim / width, maxDim / height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve({ base64Data: rawBase64, mimeType: resolvedMime });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputMime = resolvedMime === 'image/png' ? 'image/png' : 'image/webp';
      resolve({
        base64Data: canvas.toDataURL(outputMime, 0.84),
        mimeType: outputMime,
      });
    };
    img.onerror = () => resolve({ base64Data: rawBase64, mimeType: resolvedMime });
    img.src = rawBase64;
  });
}

async function postImageToEndpoint(
  endpoint: string,
  payload: {
    propertyId: string;
    imageId: string;
    fileName: string;
    mimeType: string;
    base64Data: string;
  },
  isCover: boolean,
  sortOrder: number
): Promise<UploadedImageItem | null> {
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      return {
        imageId: data.imageId,
        propertyId: data.propertyId,
        url: data.url,
        storagePath: data.storagePath,
        fileName: data.fileName,
        mimeType: data.mimeType,
        sizeBytes: data.sizeBytes,
        isCover,
        sortOrder,
      };
    }

    if (res.status !== 404 && res.status !== 405 && contentType.includes('application/json')) {
      const errData = await res.json();
      throw new BackendUploadError(errData.error || `Upload failed (HTTP ${res.status}).`);
    }
    if (res.status === 413) {
      throw new BackendUploadError('Image file is too large for upload. Please choose an image under 5 MB.');
    }
    if (res.status >= 500) {
      throw new BackendUploadError(`Server upload error (HTTP ${res.status}). Please try again.`);
    }
    return null;
  } catch (err) {
    if (err instanceof BackendUploadError) {
      throw err;
    }
    return null;
  }
}

export async function uploadPropertyImageFile(
  file: File,
  propertyId: string,
  sortOrder: number,
  isCover: boolean
): Promise<UploadedImageItem> {
  const resolvedMime = resolveMimeType(file);
  if (!resolvedMime) {
    throw new Error(`"${file.name}" is not a supported image format (JPG, JPEG, PNG, WebP only).`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5 MB file size limit.`);
  }

  const imageId = makeId('img');
  const { base64Data, mimeType } = await compressImageIfNeeded(file, resolvedMime);
  const payload = {
    propertyId,
    imageId,
    fileName: file.name,
    mimeType,
    base64Data,
  };

  // 1. Try Node/Express backend upload
  const nodeResult = await postImageToEndpoint('/api/uploads/property-image', payload, isCover, sortOrder);
  if (nodeResult) return nodeResult;

  // 2. Try Hostinger shared/cloud PHP endpoint (public_html/api/uploads/property-image.php)
  const phpResult = await postImageToEndpoint('/api/uploads/property-image.php', payload, isCover, sortOrder);
  if (phpResult) return phpResult;

  // 3. Fallback for static CDN without PHP or Node: Firebase Storage bucket
  try {
    const ext = mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';
    const storagePath = `property-images/${propertyId}/${imageId}.${ext}`;
    const blob = dataUrlToBlob(base64Data, mimeType);
    const storageRef = ref(storage, storagePath);
    await uploadBytes(storageRef, blob, { contentType: mimeType });
    const url = await getDownloadURL(storageRef);

    return {
      imageId,
      propertyId,
      url,
      storagePath,
      fileName: (file.name || `${imageId}.${ext}`).slice(0, 160),
      mimeType,
      sizeBytes: blob.size,
      isCover,
      sortOrder,
    };
  } catch (storageErr) {
    throw new Error(formatFirebaseError(storageErr, 'Image upload failed. Please try a smaller JPG, PNG, or WebP photo.'));
  }
}

export async function deleteUploadedImageFile(storagePath: string) {
  try {
    const res = await fetch('/api/uploads/property-image', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storagePath }),
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) return;
  } catch {
    // Fall back to PHP cleanup
  }

  try {
    await fetch('/api/uploads/property-image.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete', storagePath }),
    });
  } catch {
    // Non-blocking cleanup on static hosting
  }
}
