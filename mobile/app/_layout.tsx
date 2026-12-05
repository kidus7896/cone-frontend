import React from 'react';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider, useAuth } from '../src/auth';
import { isProfileComplete } from '../src/profile';
import { LookupsProvider } from '../src/lookups';
import { colors } from '../src/theme';

// New customers must give a name and area before using the app.
function ProfileGate() {
  const { user, loading } = useAuth();
  const router = useRouter();
  const segments = useSegments() as string[];
  const navState = useRootNavigationState();
  const first = segments[0];

  React.useEffect(() => {
    if (!navState?.key || loading || !user || user.role !== 'user') return;
    if (isProfileComplete(user)) return;
    if (first === 'profile-setup' || first === 'signin') return;
    router.replace('/profile-setup');
  }, [navState?.key, loading, user, first]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LookupsProvider>
          <StatusBar style="dark" />
          <ProfileGate />
          <Stack
            screenOptions={{
              headerTintColor: colors.primaryDark,
              headerTitleStyle: { color: colors.text },
              contentStyle: { backgroundColor: colors.bg },
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="listing/[id]" options={{ title: 'Ad' }} />
            <Stack.Screen name="my-listings" options={{ title: 'My ads' }} />
            <Stack.Screen name="profile-setup" options={{ title: 'Welcome', headerBackVisible: false, gestureEnabled: false }} />
            <Stack.Screen name="signin" options={{ title: 'Sign in', presentation: 'modal' }} />
          </Stack>
        </LookupsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
