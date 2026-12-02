import { useRef, useState } from 'react';
import { uploadImage } from '@/lib/cloudinary';
import { describeError } from '@/lib/errors';
import { cloudinaryConfigured } from '@/config/env';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Spinner } from '@/components/ui/Spinner';
import { ImageIcon, TrashIcon, UploadIcon, CloseIcon } from '@/components/ui/icons';

export interface ImageValue {
  imageUrl: string | null;
  imagePath: string | null;
}

/**
 * Post image management: upload, preview, replace and remove.
 *
 * Uploads go directly to Cloudinary using the UNSIGNED preset. No secret is
 * used. The image is previewed immediately in the form, before the post is
 * saved.
 */
export function ImageUploader({
  value,
  onChange,
  disabled = false,
}: {
  value: ImageValue;
  onChange: (next: ImageValue) => void;
  disabled?: boolean;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState('');

  const hasImage = Boolean(value.imageUrl);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);

    if (!cloudinaryConfigured) {
      setError(
        'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and ' +
          'VITE_CLOUDINARY_UPLOAD_PRESET in .env.local.',
      );
      return;
    }

    setUploading(true);
    try {
      const result = await uploadImage(file);
      onChange({ imageUrl: result.secureUrl, imagePath: result.publicId || null });
    } catch (err) {
      setError(describeError(err));
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = () => {
    setError(null);
    setManualUrl('');
    onChange({ imageUrl: null, imagePath: null });
  };

  const handleUseManualUrl = () => {
    const text = manualUrl.trim();
    if (!text) return;
    setError(null);
    onChange({ imageUrl: text, imagePath: null });
    setManualUrl('');
  };

  return (
    <div className="space-y-3">
      <span className="field-label">Post image</span>

      <div
        className={`relative flex min-h-[190px] items-center justify-center overflow-hidden rounded-xl border border-dashed p-3 transition ${
          hasImage ? 'border-ice-400/50 bg-ink-900/50' : 'border-ink-700 bg-ink-900/40'
        }`}
      >
        {uploading ? (
          <div className="flex flex-col items-center gap-2 text-slate-400">
            <Spinner className="h-7 w-7 text-brand-500" />
            <span className="text-xs">Uploading image…</span>
          </div>
        ) : hasImage ? (
          <>
            <img
              src={value.imageUrl ?? ''}
              alt="Post preview"
              className="max-h-56 w-auto rounded-lg object-contain"
              onError={() => setError('The image could not be loaded. Check the URL.')}
            />
            <button
              type="button"
              onClick={handleRemove}
              disabled={disabled}
              className="absolute right-2 top-2 rounded-md bg-danger-500 p-1.5 text-white shadow transition hover:bg-danger-400 disabled:opacity-60"
              aria-label="Remove image"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div className="flex flex-col items-center gap-2 text-center">
            <ImageIcon className="h-9 w-9 text-ice-400/70" />
            <p className="text-sm text-slate-300">No image selected</p>
            <p className="text-xs text-slate-500">
              Uploaded directly to Cloudinary (unsigned) with offline-friendly caching.
            </p>
          </div>
        )}
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          leftIcon={<UploadIcon className="h-4 w-4" />}
          onClick={() => fileInputRef.current?.click()}
          disabled={disabled || uploading}
        >
          {hasImage ? 'Replace image' : 'Upload image'}
        </Button>
        {hasImage && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            leftIcon={<TrashIcon className="h-4 w-4" />}
            onClick={handleRemove}
            disabled={disabled || uploading}
          >
            Remove image
          </Button>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(event) => void handleFile(event.target.files?.[0])}
        />
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex-1">
          <Input
            label="Or paste an image URL"
            placeholder="https://res.cloudinary.com/…"
            value={manualUrl}
            onChange={(event) => setManualUrl(event.target.value)}
            disabled={disabled || uploading}
          />
        </div>
        <Button
          type="button"
          variant="outline"
          onClick={handleUseManualUrl}
          disabled={disabled || uploading || !manualUrl.trim()}
        >
          Use URL
        </Button>
      </div>

      {value.imagePath && (
        <p className="text-xs text-slate-500">
          Cloudinary public ID: <span className="text-slate-400">{value.imagePath}</span>
        </p>
      )}
      {error && <p className="field-error">{error}</p>}
    </div>
  );
}
