import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ListingFilters } from '../../src/api';
import { useLookups } from '../../src/lookups';
import { usePaged } from '../../src/paged';
import { colors } from '../../src/theme';
import { Banner, Button, Chip, Empty, Field, ListingRow, PickerModal, gridProps, SelectBox } from '../../src/ui';
import type { ListingSummary } from '../../src/types';

export default function Search() {
  const params = useLocalSearchParams<{ q?: string; categoryId?: string }>();
  const { categories, areas, findCategory } = useLookups();

  const [applied, setApplied] = useState<ListingFilters>({ q: params.q || undefined, categoryId: params.categoryId || undefined });
  const [q, setQ] = useState(params.q ?? '');
  const [showFilters, setShowFilters] = useState(false);
  const [draft, setDraft] = useState<ListingFilters>(applied);
  const [pick, setPick] = useState<null | 'category' | 'area'>(null);

  // When Home sends us here with a new search word or category, start a new search.
  useEffect(() => {
    if (params.q !== undefined || params.categoryId !== undefined) {
      const next: ListingFilters = { q: params.q || undefined, categoryId: params.categoryId || undefined };
      setApplied(next);
      setDraft(next);
      setQ(params.q ?? '');
    }
  }, [params.q, params.categoryId]);

  const key = JSON.stringify(applied);
  const { items, loading, error, loadMore, refresh, total } = usePaged<ListingSummary>((p) => api.listings(applied, p), key);

  const allCategories = useMemo(
    () => categories.flatMap((c) => [c, ...(c.children ?? []).map((ch) => ({ ...ch, name: `${c.name} › ${ch.name}` }))]),
    [categories]
  );
  const cat = draft.categoryId ? findCategory(draft.categoryId) : {};
  const catLabel = cat.leaf ? `${cat.parent?.name} › ${cat.leaf.name}` : cat.parent?.name;
  const areaLabel = areas.find((a) => a.id === draft.areaId)?.name;
  const activeCount = [applied.categoryId, applied.areaId, applied.condition, applied.minPrice, applied.maxPrice].filter(Boolean).length;

  const submit = () => setApplied({ ...applied, q: q.trim() || undefined });
  const apply = () => {
    setApplied({ ...draft, q: q.trim() || undefined });
    setShowFilters(false);
  };
  const reset = () => {
    const cleared: ListingFilters = { q: q.trim() || undefined };
    setDraft(cleared);
    setApplied(cleared);
    setShowFilters(false);
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12 }}>
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 999, borderWidth: 1, borderColor: colors.border, paddingHorizontal: 14 }}>
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={q}
            onChangeText={setQ}
            onSubmitEditing={submit}
            returnKeyType="search"
            placeholder="Search Cone"
            placeholderTextColor="#94a3b8"
            style={{ flex: 1, paddingVertical: 10, paddingHorizontal: 8, fontSize: 15, color: colors.text }}
          />
        </View>
        <Pressable onPress={() => setShowFilters((v) => !v)} style={{ marginLeft: 10, padding: 6 }}>
          <Ionicons name="options-outline" size={26} color={colors.primaryDark} />
          {activeCount > 0 ? (
            <View style={{ position: 'absolute', right: 0, top: 0, backgroundColor: colors.danger, borderRadius: 8, minWidth: 16, alignItems: 'center' }}>
              <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>{activeCount}</Text>
            </View>
          ) : null}
        </Pressable>
      </View>

      {showFilters ? (
        <ScrollView style={{ maxHeight: 420, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: colors.border }} contentContainerStyle={{ padding: 16 }}>
          <SelectBox label="Category" value={catLabel} placeholder="Any category" onPress={() => setPick('category')} />
          <SelectBox label="Area" value={areaLabel} placeholder="Anywhere in Addis Ababa" onPress={() => setPick('area')} />
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 }}>Condition</Text>
          <View style={{ flexDirection: 'row', marginBottom: 14 }}>
            <Chip label="Any" active={!draft.condition} onPress={() => setDraft({ ...draft, condition: undefined })} />
            <Chip label="New" active={draft.condition === 'new'} onPress={() => setDraft({ ...draft, condition: 'new' })} />
            <Chip label="Used" active={draft.condition === 'used'} onPress={() => setDraft({ ...draft, condition: 'used' })} />
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <View style={{ flex: 1 }}>
              <Field label="Min price (ETB)" value={draft.minPrice ?? ''} keyboardType="number-pad" onChangeText={(t) => setDraft({ ...draft, minPrice: t.replace(/\D/g, '') || undefined })} />
            </View>
            <View style={{ flex: 1 }}>
              <Field label="Max price (ETB)" value={draft.maxPrice ?? ''} keyboardType="number-pad" onChangeText={(t) => setDraft({ ...draft, maxPrice: t.replace(/\D/g, '') || undefined })} />
            </View>
          </View>
          <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 }}>Sort by</Text>
          <View style={{ flexDirection: 'row', marginBottom: 16 }}>
            <Chip label="Newest" active={!draft.sort || draft.sort === 'newest'} onPress={() => setDraft({ ...draft, sort: 'newest' })} />
            <Chip label="Price: low" active={draft.sort === 'price_asc'} onPress={() => setDraft({ ...draft, sort: 'price_asc' })} />
            <Chip label="Price: high" active={draft.sort === 'price_desc'} onPress={() => setDraft({ ...draft, sort: 'price_desc' })} />
          </View>
          <Button title="Show results" onPress={apply} />
          <Button title="Clear filters" kind="outline" onPress={reset} style={{ marginTop: 8 }} />
        </ScrollView>
      ) : null}

      <PickerModal
        visible={pick === 'category'}
        title="Category"
        options={allCategories}
        selectedId={draft.categoryId}
        allowClear
        onClose={() => setPick(null)}
        onSelect={(o) => {
          setDraft({ ...draft, categoryId: o?.id });
          setPick(null);
        }}
      />
      <PickerModal
        visible={pick === 'area'}
        title="Area"
        options={areas}
        selectedId={draft.areaId}
        allowClear
        onClose={() => setPick(null)}
        onSelect={(o) => {
          setDraft({ ...draft, areaId: o?.id });
          setPick(null);
        }}
      />

      {error ? (
        <View style={{ paddingHorizontal: 12 }}>
          <Banner text={error} />
          <Button title="Try again" kind="outline" onPress={refresh} />
        </View>
      ) : null}
      {!error && !loading ? <Text style={{ color: colors.muted, paddingHorizontal: 16, paddingBottom: 8 }}>{total} {total === 1 ? 'ad' : 'ads'}</Text> : null}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        renderItem={({ item }) => <ListingRow item={item} />}
        {...gridProps}
        onEndReached={loadMore}
        onEndReachedThreshold={0.4}
        ListEmptyComponent={
          loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : error ? null : <Empty icon="search-outline" title="No ads found" text="Try different words or fewer filters." />
        }
        contentContainerStyle={{ paddingBottom: 24 }}
      />
    </SafeAreaView>
  );
}
