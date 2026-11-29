import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '../src/auth';
import { LookupsProvider } from '../src/lookups';
import { colors } from '../src/theme';

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <LookupsProvider>
          <StatusBar style="dark" />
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
            <Stack.Screen name="signin" options={{ title: 'Sign in', presentation: 'modal' }} />
          </Stack>
        </LookupsProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
