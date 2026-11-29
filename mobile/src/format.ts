import { SERVER_ORIGIN } from './config';

export function etb(n: number): string {
  return `ETB ${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;
}

// Photo links may come back relative; make them absolute.
export function mediaUrl(u: string | null | undefined): string | undefined {
  if (!u) return undefined;
  if (/^https?:\/\//i.test(u)) return u;
  return `${SERVER_ORIGIN}${u.startsWith('/') ? '' : '/'}${u}`;
}

export function timeAgo(iso: string): string {
  const t = new Date(iso).getTime();
  if (Number.isNaN(t)) return '';
  const mins = Math.max(0, Math.round((Date.now() - t) / 60000));
  if (mins < 60) return `${Math.max(1, mins)} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export const STATUS_LABEL: Record<string, string> = {
  draft: 'Draft',
  pending_review: 'Waiting for review',
  active: 'Live',
  rejected: 'Rejected',
  paused: 'Paused',
  sold: 'Sold',
  expired: 'Expired',
};
