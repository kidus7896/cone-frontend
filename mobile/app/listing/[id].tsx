import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, FlatList, Image, Linking, Modal, Pressable, ScrollView, Text, useWindowDimensions, View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/api';
import { useAuth } from '../../src/auth';
import { etb, mediaUrl, STATUS_LABEL, timeAgo } from '../../src/format';
import { useLookups } from '../../src/lookups';
import { colors } from '../../src/theme';
import { Banner, Button, Center, Chip, Field } from '../../src/ui';
import type { Listing } from '../../src/types';

const REPORT_REASONS: Array<{ id: string; label: string }> = [
  { id: 'scam', label: 'Scam or fraud' },
  { id: 'fake', label: 'Fake ad' },
  { id: 'prohibited_item', label: 'Not allowed' },
  { id: 'wrong_category', label: 'Wrong category' },
  { id: 'duplicate', label: 'Duplicate' },
  { id: 'other', label: 'Other' },
];

export default function ListingDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { user } = useAuth();
  const { findCategory, areaName } = useLookups();
  const { width } = useWindowDimensions();

  const [listing, setListing] = useState<Listing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fav, setFav] = useState(false);
  const [phone, setPhone] = useState<string | null>(null);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState('scam');
  const [reportNote, setReportNote] = useState('');
  const [reportBusy, setReportBusy] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const l = await api.listing(String(id));
      setListing(l);
      setFav(!!l.isFavorite);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load this ad.');
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  if (error) {
    return (
      <Center>
        <Banner text={error} />
        <Button title="Try again" kind="outline" onPress={load} />
      </Center>
    );
  }
  if (!listing) {
    return (
      <Center>
        <ActivityIndicator color={colors.primary} />
      </Center>
    );
  }

  const needSignIn = () => router.push('/signin');
  const isOwner = !!user && user.id === listing.seller.id;
  const cat = findCategory(listing.categoryId);
  const fieldDefs = [...(cat.leaf?.fields ?? []), ...(cat.parent?.fields ?? [])];
  const attrs = Object.entries(listing.attributes ?? {}).filter(([, v]) => v !== '' && v !== null && v !== undefined);
  const photos = [...listing.images].sort((a, b) => a.order - b.order);

  const toggleFav = async () => {
    if (!user) return needSignIn();
    const next = !fav;
    setFav(next);
    try {
      if (next) await api.favorite(listing.id);
      else await api.unfavorite(listing.id);
    } catch (e) {
      setFav(!next);
      setNote(e instanceof ApiError ? e.message : 'Could not update saved ads.');
    }
  };

  const showPhone = async () => {
    setPhoneBusy(true);
    setNote(null);
    try {
      const r = await api.revealPhone(listing.id);
      setPhone(r.phone);
    } catch (e) {
      setNote(e instanceof ApiError ? e.message : 'Could not get the phone number.');
    } finally {
      setPhoneBusy(false);
    }
  };

  const sendReport = async () => {
    setReportBusy(true);
    try {
      await api.report(listing.id, reason, reportNote.trim());
      setReporting(false);
      setReportNote('');
      Alert.alert('Thank you', 'We received your report and will review this ad.');
    } catch (e) {
      Alert.alert('Could not send report', e instanceof ApiError ? e.message : 'Please try again.');
    } finally {
      setReportBusy(false);
    }
  };

  const tg = listing.contact.telegram?.replace(/^https?:\/\/t\.me\//, '').replace(/^@/, '');
  const height = Math.round(width * 0.72);

  return (
    <>
      <ScrollView>
        {photos.length > 0 ? (
          <View>
            <FlatList
              data={photos}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              keyExtractor={(p) => p.id}
              onMomentumScrollEnd={(e) => setPhotoIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
              renderItem={({ item }) => (
                <Image source={{ uri: mediaUrl(item.url) }} style={{ width, height, backgroundColor: '#e2e8f0' }} resizeMode="cover" />
              )}
            />
            {photos.length > 1 ? (
              <View style={{ position: 'absolute', right: 12, bottom: 12, backgroundColor: 'rgba(15,23,42,0.7)', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 }}>
                <Text style={{ color: '#fff', fontSize: 12, fontWeight: '700' }}>{photoIndex + 1} / {photos.length}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View style={{ height: 160, backgroundColor: '#e2e8f0', alignItems: 'center', justifyContent: 'center' }}>
            <Ionicons name="image-outline" size={40} color="#94a3b8" />
          </View>
        )}

        <View style={{ padding: 16 }}>
          {listing.status !== 'active' ? <Banner kind="info" text={`This ad is ${STATUS_LABEL[listing.status] ?? listing.status}.`} /> : null}
          {listing.status === 'rejected' && listing.rejectReason ? <Banner text={`Reason: ${listing.rejectReason}`} /> : null}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Text style={{ flex: 1, fontSize: 21, fontWeight: '800', color: colors.text }}>{listing.title}</Text>
            <Pressable onPress={toggleFav} hitSlop={10} style={{ padding: 4 }}>
              <Ionicons name={fav ? 'heart' : 'heart-outline'} size={28} color={fav ? colors.danger : colors.muted} />
            </Pressable>
          </View>
          <Text style={{ fontSize: 24, fontWeight: '900', color: colors.primaryDark, marginTop: 6 }}>
            {etb(listing.priceEtb)}
            {listing.negotiable ? <Text style={{ fontSize: 13, fontWeight: '500', color: colors.muted }}>  negotiable</Text> : null}
          </Text>
          <Text style={{ color: colors.muted, marginTop: 6 }}>
            {areaName(listing.areaId)} · {listing.condition === 'new' ? 'New' : 'Used'} · {timeAgo(listing.createdAt)}
          </Text>
          <Text style={{ color: colors.muted, marginTop: 2 }}>
            {cat.parent?.name}{cat.leaf ? ` › ${cat.leaf.name}` : ''}
          </Text>

          {attrs.length > 0 ? (
            <View style={{ marginTop: 16, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
              {attrs.map(([k, v], i) => (
                <View key={k} style={{ flexDirection: 'row', padding: 12, borderTopWidth: i ? 1 : 0, borderTopColor: '#f1f5f9' }}>
                  <Text style={{ flex: 1, color: colors.muted }}>{fieldDefs.find((f) => f.key === k)?.label ?? k}</Text>
                  <Text style={{ fontWeight: '600', color: colors.text }}>{String(v)}</Text>
                </View>
              ))}
            </View>
          ) : null}

          <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginTop: 20, marginBottom: 6 }}>Description</Text>
          <Text style={{ fontSize: 15, lineHeight: 22, color: '#334155' }}>{listing.description}</Text>

          <View style={{ marginTop: 20, padding: 14, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border }}>
            <Text style={{ fontWeight: '800', color: colors.text, fontSize: 15 }}>{listing.seller.name?.trim() || 'Cone seller'}</Text>
            <Text style={{ color: colors.muted, marginTop: 2 }}>
              Member since {new Date(listing.seller.memberSince).getFullYear() || ''} · {listing.seller.activeListings} active ads
            </Text>
          </View>

          {note ? <View style={{ marginTop: 14 }}><Banner text={note} /></View> : null}

          {!isOwner && listing.status === 'active' ? (
            <View style={{ marginTop: 16 }}>
              {listing.contact.showPhone ? (
                phone ? (
                  <Button title={`Call ${phone}`} onPress={() => void Linking.openURL(`tel:${phone}`)} />
                ) : (
                  <Button title="Show phone number" onPress={showPhone} loading={phoneBusy} />
                )
              ) : null}
              {tg ? (
                <Button title={`Telegram @${tg}`} kind="outline" style={{ marginTop: 10 }} onPress={() => void Linking.openURL(`https://t.me/${tg}`)} />
              ) : null}
              {listing.contact.email ? (
                <Button title="Send email" kind="outline" style={{ marginTop: 10 }} onPress={() => void Linking.openURL(`mailto:${listing.contact.email}`)} />
              ) : null}
            </View>
          ) : null}

          {!isOwner ? (
            <Pressable onPress={() => (user ? setReporting(true) : needSignIn())} style={{ alignItems: 'center', padding: 22 }}>
              <Text style={{ color: colors.danger, fontWeight: '600' }}>Report this ad</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>

      <Modal visible={reporting} animationType="slide" transparent onRequestClose={() => setReporting(false)}>
        <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.5)', justifyContent: 'flex-end' }}>
          <View style={{ backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: colors.text, marginBottom: 12 }}>Report this ad</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginBottom: 12 }}>
              {REPORT_REASONS.map((r) => (
                <View key={r.id} style={{ marginBottom: 8 }}>
                  <Chip label={r.label} active={reason === r.id} onPress={() => setReason(r.id)} />
                </View>
              ))}
            </View>
            <Field label="Details (optional)" value={reportNote} onChangeText={setReportNote} multiline maxLength={500} />
            <Button title="Send report" onPress={sendReport} loading={reportBusy} />
            <Button title="Cancel" kind="outline" onPress={() => setReporting(false)} style={{ marginTop: 8 }} />
          </View>
        </View>
      </Modal>
    </>
  );
}
