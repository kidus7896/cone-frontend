import React, { useState } from 'react';
import { FlatList, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../src/api';
import { useLookups } from '../../src/lookups';
import { usePaged } from '../../src/paged';
import { colors } from '../../src/theme';
import { Banner, Button, Chip, Empty, ListingRow, gridProps } from '../../src/ui';
import type { ListingSummary } from '../../src/types';

export default function Home() {
  const router = useRouter();
  const { categories, error: lookupError, reload } = useLookups();
  const [q, setQ] = useState('');
  const { items, loading, error, loadMore, refresh } = usePaged<ListingSummary>((p) => api.listings({}, p), 'home');

  const search = () => router.navigate({ pathname: '/search', params: { q: q.trim() } });

  const header = (
    <View style={{ paddingBottom: 8 }}>
      <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
        <Text style={{ fontSize: 26, fontWeight: '900', color: colors.primary }}>Cone</Text>
        <Text style={{ color: colors.muted, marginBottom: 12 }}>Buy and sell in Addis Ababa</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={search}
            returnKeyType="search"
            placeholder="Search cars, phones, apartments..."
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, paddingVertical: 11, paddingHorizontal: 8, fontSize: 15, color: colors.text }}
          />
        </View>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingVertical: 14 }}>
        {categories.map((c) => (
          <Chip key={c.id} label={c.name} onPress={() => router.navigate({ pathname: '/search', params: { categoryId: c.id } })} />
        ))}
      </ScrollView>
      <Text style={{ fontSize: 17, fontWeight: '800', color: colors.text, paddingHorizontal: 16, marginBottom: 10 }}>Latest ads</Text>
      {lookupError ? (
        <View style={{ paddingHorizontal: 16 }}>
          <Banner text={lookupError} />
          <Button title="Try again" kind="outline" onPress={reload} />
        </View>
      ) : null}
      {error ? (
        <View style={{ paddingHorizontal: 16 }}>
          <Banner text={error} />
          <Button title="Try again" kind="outline" onPress={refresh} />
        </View>
      ) : null}
    </View>
  );

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ListingRow item={item} />}
        {...gridProps}
        ListHeaderComponent={header}
        ListEmptyComponent={!loading && !error ? <Empty icon="pricetags-outline" title="No ads yet" text="Be the first to post one." /> : null}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        refreshing={false}
        onRefresh={refresh}
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </SafeAreaView>
  );
}

