export type ListingStatus =
  | 'draft' | 'pending_review' | 'active' | 'rejected' | 'paused' | 'sold' | 'expired';

export interface CategoryField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'select';
  options?: string[];
  required?: boolean;
}
export interface Category {
  id: string;
  parentId: string | null;
  name: string;
  slug: string;
  fields?: CategoryField[];
  children?: Category[];
}
export interface Area {
  id: string;
  parentId: string | null;
  name: string;
}
export interface ListingSummary {
  id: string;
  title: string;
  priceEtb: number;
  negotiable: boolean;
  condition: 'new' | 'used';
  areaName: string;
  categoryId: string;
  coverThumbUrl: string | null;
  createdAt: string;
}
export interface ListingImage { id: string; url: string; thumbUrl: string; order: number }
export interface Seller { id: string; name: string | null; memberSince: string; activeListings: number }
export interface Listing {
  id: string;
  title: string;
  description: string;
  priceEtb: number;
  negotiable: boolean;
  condition: 'new' | 'used';
  categoryId: string;
  areaId: string;
  attributes: Record<string, string | number | boolean>;
  images: ListingImage[];
  contact: { showPhone: boolean; telegram: string | null; email: string | null };
  status: ListingStatus;
  rejectReason?: string | null;
  seller: Seller;
  isFavorite?: boolean;
  createdAt: string;
  updatedAt: string;
}
export interface User {
  id: string;
  name: string | null;
  phone?: string | null;
  email?: string | null;
  role: 'user' | 'moderator' | 'super_admin';
  status?: string;
  areaId?: string | null;
  createdAt: string;
}
export interface Page<T> { items: T[]; page: number; pageSize: number; total: number }
