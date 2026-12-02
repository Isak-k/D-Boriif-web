/** Shared form validators (mirroring the Android app's URL rules where relevant). */

/** Any valid http(s) URL. */
export function isValidHttpUrl(value: string): boolean {
  const text = value.trim();
  if (!text) return false;
  try {
    const url = new URL(text);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * A valid HTTPS Google Play Store app URL:
 *   https://play.google.com/store/apps/details?id=<package>
 * Accepts regional hosts such as `play.google.com` only (optionally with a
 * locale prefix like `/store/apps/details`). The `id` query param is required.
 */
export function isValidPlayStoreUrl(value: string): boolean {
  const text = value.trim();
  if (!text) return false;
  try {
    const url = new URL(text);
    if (url.protocol !== 'https:') return false;
    const host = url.hostname.toLowerCase();
    if (host !== 'play.google.com' && !host.endsWith('.play.google.com')) {
      return false;
    }
    if (!url.pathname.startsWith('/store/apps/details')) return false;
    const id = url.searchParams.get('id');
    return Boolean(id && /^[a-zA-Z0-9._]+$/.test(id));
  } catch {
    return false;
  }
}

/** Optional URL: empty is allowed; otherwise must be a valid http(s) URL. */
export function validateOptionalHttpUrl(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  return isValidHttpUrl(text) ? null : 'Enter a valid link starting with http:// or https://';
}

/** Optional "Get it now" link: a Play Store link, a bare package name, or an http(s) URL. */
export function validateOptionalDownloadUrl(value: string): string | null {
  const text = value.trim();
  if (!text) return null;
  if (isValidPlayStoreUrl(text) || isValidHttpUrl(text)) return null;
  // Bare Android package name (e.g. com.example.app).
  if (/^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z0-9_]+){1,}$/.test(text)) return null;
  return 'Enter a Play Store link, package name, or http(s) URL';
}

export function isNonEmpty(value: string): boolean {
  return value.trim().length > 0;
}
