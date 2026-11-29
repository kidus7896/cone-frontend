import Constants from 'expo-constants';

// Where the Cone backend lives. Change "apiUrl" in app.json (or set EXPO_PUBLIC_API_URL
// when building) and rebuild the app.
const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
const fromJson = (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl;
const raw = (fromEnv || fromJson || '').replace(/\/+$/, '');

export const API_URL = /\/api\/v1$/.test(raw) ? raw : `${raw}/api/v1`;
export const SERVER_ORIGIN = API_URL.replace(/\/api\/v1$/, '');
