import type { Timestamp } from 'firebase/firestore';

/** Human-readable date from a Firestore Timestamp. */
export function formatTimestamp(ts: Timestamp | null | undefined): string {
  if (!ts) return '-';
  try {
    return ts.toDate().toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '-';
  }
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return value.toLocaleString();
}

/** Truncate a string for table cells. */
export function truncate(value: string, max = 80): string {
  const text = value ?? '';
  return text.length > max ? `${text.slice(0, max - 1)}\u2026` : text;
}
