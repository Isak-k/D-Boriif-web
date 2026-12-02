import { cloudinaryConfig, cloudinaryConfigured, notifyWorkerUrl } from '@/config/env';
import { auth } from '@/config/firebase';

/**
 * Cloudinary integration - UNSIGNED uploads only.
 *
 * SECURITY
 *  - Only the Cloudinary *cloud name* and an *unsigned* upload preset are used.
 *    Neither is a secret. No API key/secret ever reaches the browser.
 *  - Deletion of an asset from Cloudinary requires signed credentials and is
 *    therefore performed ONLY by the trusted backend (Cloudflare Worker) via
 *    {@link deleteImageViaWorker}. This module never signs anything.
 */

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
}

/** True when an image URL points at a Cloudinary delivery asset. */
export function isCloudinaryUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  return /^https?:\/\/res\.cloudinary\.com\//i.test(url);
}

/**
 * Upload an image file with the unsigned preset and return its secure URL and
 * public id. Throws a clear error when Cloudinary is not configured or the
 * upload is rejected.
 */
export async function uploadImage(file: File): Promise<CloudinaryUploadResult> {
  if (!cloudinaryConfigured) {
    throw new Error(
      'Cloudinary is not configured. Set VITE_CLOUDINARY_CLOUD_NAME and ' +
        'VITE_CLOUDINARY_UPLOAD_PRESET in .env.local.',
    );
  }
  if (!file.type.startsWith('image/')) {
    throw new Error('Only image files can be uploaded.');
  }

  const endpoint =
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(
      cloudinaryConfig.cloudName,
    )}/image/upload`;

  const form = new FormData();
  form.append('file', file);
  form.append('upload_preset', cloudinaryConfig.uploadPreset);
  if (cloudinaryConfig.folder) {
    form.append('folder', cloudinaryConfig.folder);
  }

  let response: Response;
  try {
    response = await fetch(endpoint, { method: 'POST', body: form });
  } catch {
    throw new Error('Could not reach Cloudinary. Check your connection and try again.');
  }

  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    const message =
      (body && body.error && body.error.message) ||
      `Upload failed (${response.status}).`;
    throw new Error(message);
  }

  const secureUrl: string | undefined = body.secure_url;
  const publicId: string | undefined = body.public_id;
  if (!secureUrl) {
    throw new Error('Cloudinary did not return an image URL.');
  }
  return { secureUrl, publicId: publicId ?? '' };
}

/**
 * Securely delete a post's Cloudinary asset through the trusted backend.
 *
 * The Worker verifies the caller's Firebase ID token, re-checks administrator
 * authorization, signs the Cloudinary `destroy` with secrets held only on the
 * server, and clears the post's image fields only after the asset is gone.
 *
 * REQUIRES the Cloudflare Worker to be deployed and VITE_NOTIFY_WORKER_URL set.
 * Until then this throws a clear "unavailable" error.
 */
export async function deleteImageViaWorker(postId: string): Promise<void> {
  if (!notifyWorkerUrl) {
    throw new Error(
      'Secure image deletion is unavailable: the trusted backend ' +
        '(Cloudflare Worker) is not deployed or VITE_NOTIFY_WORKER_URL is not set.',
    );
  }
  const idToken = await auth?.currentUser?.getIdToken();
  if (!idToken) {
    throw new Error('You must be signed in as an administrator.');
  }

  let response: Response;
  try {
    response = await fetch(notifyWorkerUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'deleteImage', postId }),
    });
  } catch {
    throw new Error('Could not reach the image deletion service.');
  }

  if (!response.ok) {
    throw new Error(await deleteImageErrorMessage(response));
  }
}

/** Best-effort push announcement after a post is published (mirrors the app). */
export async function notifyPublished(postId: string): Promise<void> {
  if (!notifyWorkerUrl) return;
  try {
    const idToken = await auth?.currentUser?.getIdToken();
    if (!idToken) return;
    await fetch(notifyWorkerUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ postId }),
    });
  } catch {
    // Never block publishing on the announcement.
  }
}

async function deleteImageErrorMessage(response: Response): Promise<string> {
  try {
    const decoded = await response.json();
    switch (decoded?.error) {
      case 'no_image':
        return 'This post has no image to delete.';
      case 'not_found':
        return 'The post no longer exists.';
      case 'unsupported_image':
        return 'The image is not a Cloudinary asset and cannot be deleted here.';
      case 'not_configured':
        return 'Image deletion is not configured on the server.';
      case 'forbidden':
        return 'You are not authorized to delete this image.';
      case 'cloudinary_delete_failed':
        return 'The image could not be deleted from storage. Please try again.';
    }
  } catch {
    // fall through
  }
  return `Image deletion failed (${response.status}).`;
}
