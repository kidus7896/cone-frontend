import React from 'react';
import { ActivityIndicator, FlatList, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useRouter } from 'expo-router';
import { api } from '../../src/api';
import { useAuth } from '../../src/auth';
import { usePaged } from '../../src/paged';
import { colors } from '../../src/theme';
import { Banner, Button, Empty, ListingRow, gridProps } from '../../src/ui';
import type { ListingSummary } from '../../src/types';

export default function Favorites() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, loading, error, loadMore, refresh } = usePaged<ListingSummary>((p) => api.favorites(p), 'fav', !!user);

  // Saved list may have changed on an ad's page; reload when this tab is shown again.
  useFocusEffect(
    React.useCallback(() => {
      if (user) refresh();
    }, [user, refresh])
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <Text style={{ fontSize: 22, fontWeight: '900', color: colors.text, padding: 16 }}>Saved ads</Text>
      {!user ? (
        <View style={{ padding: 16 }}>
          <Empty icon="heart-outline" title="Sign in to see your saved ads" />
          <Button title="Sign in" onPress={() => router.push('/signin')} />
        </View>
      ) : (
        <>
          {error ? <View style={{ paddingHorizontal: 12 }}><Banner text={error} /></View> : null}
          <FlatList
            data={items}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => <ListingRow item={item} />}
        {...gridProps}
            onEndReached={loadMore}
            ListEmptyComponent={
              loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : error ? null : <Empty icon="heart-outline" title="Nothing saved yet" text="Tap the heart on an ad to keep it here." />
            }
          />
        </>
      )}
    </SafeAreaView>
  );
}
