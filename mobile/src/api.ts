import * as SecureStore from 'expo-secure-store';
import { API_URL } from './config';
import type { Area, Category, Listing, ListingSummary, Page, User } from './types';

export class ApiError extends Error {
  code: string;
  status: number;
  fields?: Record<string, string>;
  constructor(code: string, message: string, status = 0, fields?: Record<string, string>) {
    super(message);
    this.code = code;
    this.status = status;
    this.fields = fields;
  }
}

const TOKEN_KEY = 'cone_token';
const DEVICE_KEY = 'cone_device_id';

let token: string | null = null;
let deviceId: string | null = null;
let onUnauthorized: (() => void) | null = null;

export function setUnauthorizedHandler(fn: () => void) {
  onUnauthorized = fn;
}

export async function loadToken(): Promise<string | null> {
  try {
    token = await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    token = null;
  }
  return token;
}

export async function saveToken(t: string | null) {
  token = t;
  try {
    if (t) await SecureStore.setItemAsync(TOKEN_KEY, t);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // keep the in-memory token even if secure storage fails
  }
}

async function getDeviceId(): Promise<string> {
  if (deviceId) return deviceId;
  try {
    const saved = await SecureStore.getItemAsync(DEVICE_KEY);
    if (saved) {
      deviceId = saved;
      return saved;
    }
  } catch {
    // fall through and make a new one
  }
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let id = 'app-';
  for (let i = 0; i < 28; i++) id += chars[Math.floor(Math.random() * chars.length)];
  deviceId = id;
  try {
    await SecureStore.setItemAsync(DEVICE_KEY, id);
  } catch {
    // ignore
  }
  return id;
}

interface Options {
  body?: unknown;
  query?: Record<string, string | number | undefined | null>;
  form?: FormData;
}

async function request<T>(method: string, path: string, opts: Options = {}): Promise<T> {
  let url = `${API_URL}${path}`;
  if (opts.query) {
    const qs = Object.entries(opts.query)
      .filter(([, v]) => v !== undefined && v !== null && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join('&');
    if (qs) url += `?${qs}`;
  }
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Device-Id': await getDeviceId(),
    // Skips the GitHub Codespaces "forwarded port" warning page when testing against a Codespace.
    'X-Tunnel-Skip-AntiPhishing-Page': 'true',
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  let body: BodyInit | undefined;
  if (opts.form) {
    body = opts.form; // do not set Content-Type; fetch adds the multipart boundary
  } else if (opts.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.body);
  }

  let res: Response;
  try {
    res = await fetch(url, { method, headers, body });
  } catch {
    throw new ApiError('network', 'Cannot reach the Cone server. Check your internet connection and try again.');
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  let json: any = null;
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new ApiError(
        'bad_response',
        `The server sent an unexpected reply (status ${res.status}: ${text.replace(/\s+/g, ' ').slice(0, 90)}). It may be asleep or its address may have changed.`,
        res.status
      );
    }
  }
  if (!res.ok) {
    const err = json?.error;
    if (res.status === 401 && token && onUnauthorized) onUnauthorized();
    throw new ApiError(
      err?.code ?? `http_${res.status}`,
      err?.message ?? `Something went wrong (${res.status}).`,
      res.status,
      err?.fields
    );
  }
  return json as T;
}

export type ListingFilters = {
  q?: string;
  categoryId?: string;
  areaId?: string;
  condition?: 'new' | 'used';
  minPrice?: string;
  maxPrice?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc';
};

export interface ListingInput {
  title?: string;
  description?: string;
  priceEtb?: number;
  negotiable?: boolean;
  condition?: 'new' | 'used';
  categoryId?: string;
  areaId?: string;
  attributes?: Record<string, unknown>;
  contact?: { showPhone: boolean; telegram?: string | null; email?: string | null };
}

export const api = {
  requestOtp: (phone: string) => request<void>('POST', '/auth/otp/request', { body: { phone } }),
  verifyOtp: (phone: string, code: string, consent: boolean) =>
    request<{ token?: string; user?: User; mfaRequired?: boolean }>('POST', '/auth/otp/verify', {
      body: { phone, code, consent },
    }),
  logout: () => request<void>('POST', '/auth/logout'),
  me: () => request<User>('GET', '/me'),
  updateMe: (b: { name?: string; email?: string | null; areaId?: string | null }) =>
    request<User>('PATCH', '/me', { body: b }),
  requestDeletion: () => request<void>('POST', '/me/deletion-request'),

  categories: () => request<{ items: Category[] }>('GET', '/categories').then((r) => r.items),
  areas: () => request<{ items: Area[] }>('GET', '/areas').then((r) => r.items),

  listings: (f: ListingFilters, page: number) =>
    request<Page<ListingSummary>>('GET', '/listings', {
      query: { ...f, page, pageSize: 20 },
    }),
  listing: (id: string) => request<Listing>('GET', `/listings/${id}`),
  revealPhone: (id: string) => request<{ phone: string }>('POST', `/listings/${id}/phone`),
  report: (id: string, reason: string, note?: string) =>
    request<void>('POST', `/listings/${id}/report`, { body: { reason, note: note || undefined } }),
  favorite: (id: string) => request<void>('PUT', `/listings/${id}/favorite`),
  unfavorite: (id: string) => request<void>('DELETE', `/listings/${id}/favorite`),
  favorites: (page: number) => request<Page<ListingSummary>>('GET', '/me/favorites', { query: { page, pageSize: 20 } }),

  myListings: (page: number) => request<Page<Listing>>('GET', '/me/listings', { query: { page, pageSize: 20 } }),
  createListing: (b: ListingInput) => request<Listing>('POST', '/listings', { body: b }),
  uploadImage: (id: string, uri: string) => {
    const form = new FormData();
    form.append('file', { uri, name: 'photo.jpg', type: 'image/jpeg' } as unknown as Blob);
    return request<unknown>('POST', `/listings/${id}/images`, { form });
  },
  submitListing: (id: string) => request<Listing>('POST', `/listings/${id}/submit`),
  deleteListing: (id: string) => request<void>('DELETE', `/listings/${id}`),
  setStatus: (id: string, action: 'pause' | 'resume' | 'mark_sold' | 'renew') =>
    request<Listing>('POST', `/listings/${id}/status`, { body: { action } }),
};
