import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { storage } from '@/src/services/firebase/config';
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

async function compressImageIfNeeded(file: File): Promise<{
  base64Data: string;
  mimeType: 'image/jpeg' | 'image/png' | 'image/webp';
}> {
  const rawBase64 = await readFileAsBase64(file);
  if (file.size <= 1.2 * 1024 * 1024) {
    const normalizedMime =
      file.type === 'image/jpg'
        ? 'image/jpeg'
        : (file.type as 'image/jpeg' | 'image/png' | 'image/webp');
    return { base64Data: rawBase64, mimeType: normalizedMime };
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
        resolve({ base64Data: rawBase64, mimeType: 'image/jpeg' });
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputMime = file.type === 'image/png' ? 'image/png' : 'image/webp';
      resolve({
        base64Data: canvas.toDataURL(outputMime, 0.84),
        mimeType: outputMime,
      });
    };
    img.onerror = () => resolve({ base64Data: rawBase64, mimeType: 'image/jpeg' });
    img.src = rawBase64;
  });
}

export async function uploadPropertyImageFile(
  file: File,
  propertyId: string,
  sortOrder: number,
  isCover: boolean
): Promise<UploadedImageItem> {
  if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
    throw new Error(`"${file.name}" is not a supported image format (JPG, JPEG, PNG, WebP only).`);
  }
  if (file.size > MAX_FILE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5 MB file size limit.`);
  }

  const imageId = makeId('img');
  const { base64Data, mimeType } = await compressImageIfNeeded(file);

  // Try Node/Express backend upload first
  try {
    const res = await fetch('/api/uploads/property-image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        propertyId,
        imageId,
        fileName: file.name,
        mimeType,
        base64Data,
      }),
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
      throw new Error(errData.error || 'Failed to upload image.');
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      // Fall through to Firebase Storage only when backend route is unavailable
    }
  }

  // Fallback for static public_html hosting: Firebase Storage bucket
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
    fileName: file.name.slice(0, 160),
    mimeType,
    sizeBytes: blob.size,
    isCover,
    sortOrder,
  };
}

export async function deleteUploadedImageFile(storagePath: string) {
  try {
    await fetch('/api/uploads/property-image', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ storagePath }),
    });
  } catch {
    // Non-blocking cleanup on static hosting
  }
}
