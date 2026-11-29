import React from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { api, ApiError } from '../src/api';
import { useAuth } from '../src/auth';
import { etb, mediaUrl, STATUS_LABEL } from '../src/format';
import { usePaged } from '../src/paged';
import { colors } from '../src/theme';
import { Banner, Button, Empty } from '../src/ui';
import type { Listing } from '../src/types';

const STATUS_COLOR: Record<string, string> = {
  active: '#059669', pending_review: '#d97706', rejected: '#e11d48', paused: '#64748b', sold: '#2563eb', expired: '#64748b', draft: '#64748b',
};

export default function MyListings() {
  const router = useRouter();
  const { user } = useAuth();
  const { items, loading, error, loadMore, refresh } = usePaged<Listing>((p) => api.myListings(p), 'mine', !!user);
  const [msg, setMsg] = React.useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      if (user) refresh();
    }, [user, refresh])
  );

  const act = async (fn: () => Promise<unknown>) => {
    setMsg(null);
    try {
      await fn();
      refresh();
    } catch (e) {
      setMsg(e instanceof ApiError ? e.message : 'That did not work. Please try again.');
    }
  };

  const confirmDelete = (l: Listing) =>
    Alert.alert('Delete this ad?', l.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void act(() => api.deleteListing(l.id)) },
    ]);

  if (!user) {
    return (
      <View style={{ padding: 20 }}>
        <Empty icon="person-outline" title="Sign in to see your ads" />
        <Button title="Sign in" onPress={() => router.push('/signin')} />
      </View>
    );
  }

  return (
    <FlatList
      data={items}
      keyExtractor={(i) => i.id}
      onEndReached={loadMore}
      contentContainerStyle={{ padding: 12 }}
      ListHeaderComponent={
        <>
          {msg ? <Banner text={msg} /> : null}
          {error ? <Banner text={error} /> : null}
        </>
      }
      ListEmptyComponent={
        loading ? <ActivityIndicator style={{ marginTop: 40 }} color={colors.primary} /> : error ? null : <Empty icon="pricetags-outline" title="You have no ads yet" text="Use the Sell tab to post your first ad." />
      }
      renderItem={({ item: l }) => {
        const cover = mediaUrl([...l.images].sort((a, b) => a.order - b.order)[0]?.thumbUrl);
        return (
          <View style={{ backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, padding: 10, marginBottom: 10 }}>
            <Pressable onPress={() => router.push({ pathname: '/listing/[id]', params: { id: l.id } })} style={{ flexDirection: 'row' }}>
              {cover ? (
                <Image source={{ uri: cover }} style={{ width: 80, height: 80, borderRadius: 8, backgroundColor: '#f1f5f9' }} />
              ) : (
                <View style={{ width: 80, height: 80, borderRadius: 8, backgroundColor: '#f1f5f9' }} />
              )}
              <View style={{ flex: 1, paddingLeft: 12 }}>
                <Text numberOfLines={2} style={{ fontWeight: '700', color: colors.text, fontSize: 15 }}>{l.title || 'Untitled ad'}</Text>
                <Text style={{ color: colors.primaryDark, fontWeight: '800', marginTop: 3 }}>{etb(l.priceEtb)}</Text>
                <Text style={{ color: STATUS_COLOR[l.status] ?? colors.muted, fontWeight: '700', fontSize: 12, marginTop: 4 }}>
                  {STATUS_LABEL[l.status] ?? l.status}
                </Text>
              </View>
            </Pressable>
            {l.status === 'rejected' && l.rejectReason ? (
              <Text style={{ color: colors.danger, fontSize: 12, marginTop: 8 }}>Reason: {l.rejectReason}</Text>
            ) : null}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 10, gap: 8 }}>
              {l.status === 'active' ? (
                <>
                  <Button title="Pause" kind="outline" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => void act(() => api.setStatus(l.id, 'pause'))} />
                  <Button title="Mark sold" kind="outline" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => void act(() => api.setStatus(l.id, 'mark_sold'))} />
                </>
              ) : null}
              {l.status === 'paused' ? (
                <Button title="Resume" kind="outline" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => void act(() => api.setStatus(l.id, 'resume'))} />
              ) : null}
              {l.status === 'expired' ? (
                <Button title="Renew" kind="outline" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => void act(() => api.setStatus(l.id, 'renew'))} />
              ) : null}
              {l.status === 'draft' || l.status === 'rejected' ? (
                <Button title="Submit again" kind="outline" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => void act(() => api.submitListing(l.id))} />
              ) : null}
              <Button title="Delete" kind="danger" style={{ paddingVertical: 8, paddingHorizontal: 14 }} onPress={() => confirmDelete(l)} />
            </View>
          </View>
        );
      }}
    />
  );
}
