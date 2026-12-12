import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2, UploadCloud } from 'lucide-react';
import {
  deleteUploadedImageFile,
  UploadedImageItem,
  uploadPropertyImageFile,
} from '@/src/services/storage/uploadService';

interface ImageUploaderProps {
  propertyId: string;
  images: UploadedImageItem[];
  onChange: (images: UploadedImageItem[]) => void;
  maxImages?: number;
}

export function ImageUploader({
  propertyId,
  images,
  onChange,
  maxImages = 15,
}: ImageUploaderProps) {
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg(null);

    const remaining = maxImages - images.length;
    if (remaining <= 0) {
      setErrorMsg(`Maximum ${maxImages} images allowed per property.`);
      return;
    }

    const selected = Array.from(fileList).slice(0, remaining);
    setUploading(true);
    const nextList = [...images];

    try {
      for (const file of selected) {
        const isCover = nextList.length === 0;
        const uploaded = await uploadPropertyImageFile(file, propertyId, nextList.length, isCover);
        nextList.push(uploaded);
      }
      onChange(nextList);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const setCover = (imageId: string) => {
    onChange(
      images.map((img) => ({
        ...img,
        isCover: img.imageId === imageId,
      }))
    );
  };

  const moveImage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= images.length) return;
    const copy = [...images];
    const [moved] = copy.splice(index, 1);
    copy.splice(target, 0, moved);
    onChange(copy.map((item, idx) => ({ ...item, sortOrder: idx })));
  };

  const removeImage = async (img: UploadedImageItem) => {
    try {
      await deleteUploadedImageFile(img.storagePath);
    } catch {
      // Non-blocking cleanup
    }
    const filtered = images.filter((item) => item.imageId !== img.imageId);
    if (filtered.length > 0 && !filtered.some((i) => i.isCover)) {
      filtered[0] = { ...filtered[0], isCover: true };
    }
    onChange(filtered.map((item, idx) => ({ ...item, sortOrder: idx })));
  };

  return (
    <div className="space-y-4">
      <label className="flex flex-col items-center justify-center border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl p-6 bg-slate-50 cursor-pointer transition-colors">
        <UploadCloud className="w-8 h-8 text-blue-600 mb-2" />
        <span className="text-sm font-semibold text-slate-800">
          {uploading ? 'Uploading & optimizing photos...' : 'Click to upload property photos'}
        </span>
        <span className="text-xs text-slate-500 mt-1">
          JPG, JPEG, PNG, or WebP · Max 5 MB each · Up to {maxImages} photos ({images.length}/{maxImages} uploaded)
        </span>
        <input
          type="file"
          multiple
          accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
          disabled={uploading || images.length >= maxImages}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />
      </label>

      {errorMsg && (
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
          {errorMsg}
        </div>
      )}

      {images.length === 0 ? (
        <div className="p-6 rounded-xl border border-slate-200 bg-white text-center text-xs text-slate-500 flex flex-col items-center gap-2">
          <ImagePlus className="w-6 h-6 text-slate-400" />
          <span>No photos uploaded yet. Adding clear photos increases tenant enquiries.</span>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {images.map((img, idx) => (
            <div
              key={img.imageId}
              className={`rounded-xl border overflow-hidden bg-white ${
                img.isCover ? 'border-blue-600 ring-2 ring-blue-100' : 'border-slate-200'
              }`}
            >
              <div className="relative aspect-[4/3] bg-slate-100">
                <img
                  src={img.url}
                  alt={img.fileName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {img.isCover && (
                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                    Cover Photo
                  </span>
                )}
              </div>
              <div className="p-2 flex items-center justify-between gap-1 border-t border-slate-100">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => moveImage(idx, -1)}
                    disabled={idx === 0}
                    title="Move Left"
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => moveImage(idx, 1)}
                    disabled={idx === images.length - 1}
                    title="Move Right"
                    className="p-1 rounded hover:bg-slate-100 disabled:opacity-30 text-slate-600"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCover(img.imageId)}
                    title="Set as Cover"
                    className={`p-1 rounded ${
                      img.isCover ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500 hover:bg-slate-100'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${img.isCover ? 'fill-current' : ''}`} />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeImage(img)}
                    title="Remove Photo"
                    className="p-1 rounded text-rose-500 hover:bg-rose-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
