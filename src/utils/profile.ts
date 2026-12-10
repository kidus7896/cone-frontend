import type { User } from '../types';

/** A customer profile is complete once there is a name (2+ letters), a contact phone number and an area. */
export function isProfileComplete(user: User | null | undefined): boolean {
  return !!user && (user.name ?? '').trim().length >= 2 && !!user.area_id && !!user.phone;
}
