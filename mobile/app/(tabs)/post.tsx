import React, { useMemo, useState } from 'react';
import { Alert, Image, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/api';
import { useAuth } from '../../src/auth';
import { useLookups } from '../../src/lookups';
import { colors } from '../../src/theme';
import { Banner, Button, Chip, Empty, Field, PickerModal, SelectBox } from '../../src/ui';
import type { Category } from '../../src/types';

const MAX_PHOTOS = 8;

export default function Post() {
  const router = useRouter();
  const { user } = useAuth();
  const { categories, areas } = useLookups();

  const [photos, setPhotos] = useState<string[]>([]);
  const [title, setTitle] = useState('');
  const [parent, setParent] = useState<Category | null>(null);
  const [sub, setSub] = useState<Category | null>(null);
  const [areaId, setAreaId] = useState<string | undefined>();
  const [price, setPrice] = useState('');
  const [negotiable, setNegotiable] = useState(false);
  const [condition, setCondition] = useState<'new' | 'used'>('used');
  const [description, setDescription] = useState('');
  const [attrs, setAttrs] = useState<Record<string, string>>({});
  const [showPhone, setShowPhone] = useState(true);
  const [telegram, setTelegram] = useState('');
  const [email, setEmail] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pick, setPick] = useState<null | 'parent' | 'sub' | 'area'>(null);

  const leaf: Category | null = parent ? (parent.children && parent.children.length > 0 ? sub : parent) : null;
  const fieldDefs = useMemo(() => leaf?.fields ?? [], [leaf]);
  const areaName = areas.find((a) => a.id === areaId)?.name;

  if (!user) {
    return (
      <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg, padding: 16 }}>
        <Empty icon="add-circle-outline" title="Sign in to post an ad" text="It takes a minute. We email you a code." />
        <Button title="Sign in" onPress={() => router.push('/signin')} />
      </SafeAreaView>
    );
  }

  const addPhotos = async () => {
    const left = MAX_PHOTOS - photos.length;
    if (left <= 0) return;
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: left,
      quality: 0.7,
    });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const takePhoto = async () => {
    if (photos.length >= MAX_PHOTOS) return;
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Camera permission needed', 'Allow the camera in your phone settings to take photos.');
      return;
    }
    const r = await ImagePicker.launchCameraAsync({ quality: 0.7 });
    if (!r.canceled) setPhotos((p) => [...p, ...r.assets.map((a) => a.uri)].slice(0, MAX_PHOTOS));
  };

  const validate = (): Record<string, string> => {
    const e: Record<string, string> = {};
    if (photos.length === 0) e.photos = 'Add at least one photo';
    if (title.trim().length < 3) e.title = 'Title must be at least 3 characters';
    if (!parent) e.category = 'Choose a category';
    else if (!leaf) e.subcategory = 'Choose a subcategory';
    if (!areaId) e.area = 'Choose an area';
    const n = Number(price);
    if (!price || Number.isNaN(n) || n < 1) e.price = 'Enter a price of at least 1 ETB';
    if (description.trim().length < 5) e.description = 'Description must be at least 5 characters';
    for (const f of fieldDefs) {
      if (f.required && !(attrs[f.key] ?? '').trim()) e[`attr:${f.key}`] = `${f.label} is required`;
    }
    if (!showPhone && !telegram.trim() && !email.trim()) e.contact = 'Give buyers at least one way to contact you';
    return e;
  };

  const reset = () => {
    setPhotos([]); setTitle(''); setParent(null); setSub(null); setAreaId(undefined); setPrice('');
    setNegotiable(false); setCondition('used'); setDescription(''); setAttrs({}); setShowPhone(true);
    setTelegram(''); setEmail(''); setErrors({}); setBanner(null);
  };

  const submit = async () => {
    const e = validate();
    setErrors(e);
    setBanner(null);
    if (Object.keys(e).length > 0) {
      setBanner('Please fix the highlighted items.');
      return;
    }
    setBusy(true);
    let draftId: string | null = null;
    try {
      const attributes: Record<string, unknown> = {};
      for (const f of fieldDefs) {
        const raw = (attrs[f.key] ?? '').trim();
        if (!raw) continue;
        attributes[f.key] = f.type === 'number' && !Number.isNaN(Number(raw)) ? Number(raw) : raw;
      }
      const created = await api.createListing({
        title: title.trim(),
        description: description.trim(),
        priceEtb: Math.round(Number(price)),
        negotiable,
        condition,
        categoryId: leaf!.id,
        areaId: areaId!,
        attributes,
        contact: {
          showPhone,
          telegram: telegram.trim().replace(/^@/, '') || null,
          email: email.trim() || null,
        },
      });
      draftId = created.id;
      for (let i = 0; i < photos.length; i++) {
        try {
          await api.uploadImage(created.id, photos[i]);
        } catch (err) {
          throw new ApiError(
            'upload_failed',
            `Photo ${i + 1} could not be uploaded${err instanceof ApiError ? `: ${err.message}` : '.'} Your ad was saved as a draft in My ads.`
          );
        }
      }
      const result = await api.submitListing(created.id);
      reset();
      if (result.status === 'active') {
        Alert.alert('Your ad is live!', 'Buyers can see it now.', [
          { text: 'See my ads', onPress: () => router.push('/my-listings') },
          { text: 'OK' },
        ]);
        return;
      }
      if (result.status === 'rejected') {
        Alert.alert('Your ad was not approved', result.rejectReason || 'This ad cannot be shown on Cone.', [
          { text: 'See my ads', onPress: () => router.push('/my-listings') },
          { text: 'OK' },
        ]);
        return;
      }
      Alert.alert('Ad sent for review', 'We are checking your ad. If a person needs to look at it, this usually takes a few hours.', [
        { text: 'See my ads', onPress: () => router.push('/my-listings') },
        { text: 'OK' },
      ]);
    } catch (err) {
      if (err instanceof ApiError) {
        const fe: Record<string, string> = {};
        for (const [k, v] of Object.entries(err.fields ?? {})) {
          if (k.startsWith('attributes.')) fe[`attr:${k.slice('attributes.'.length)}`] = v;
          else fe[k === 'priceEtb' ? 'price' : k === 'photos' ? 'photos' : k] = v;
        }
        setErrors(fe);
        setBanner(err.message + (draftId && err.code !== 'upload_failed' ? ' Your ad was saved as a draft in My ads.' : ''));
      } else {
        setBanner('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 22, fontWeight: '900', color: colors.text, marginBottom: 14 }}>Post an ad</Text>
        {banner ? <Banner text={banner} /> : null}

        <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 }}>Photos ({photos.length}/{MAX_PHOTOS})</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }}>
          {photos.map((uri, i) => (
            <View key={uri + i} style={{ marginRight: 10 }}>
              <Image source={{ uri }} style={{ width: 88, height: 88, borderRadius: 10, backgroundColor: '#e2e8f0' }} />
              {i === 0 ? (
                <View style={{ position: 'absolute', left: 4, bottom: 4, backgroundColor: colors.primary, borderRadius: 6, paddingHorizontal: 6 }}>
                  <Text style={{ color: '#fff', fontSize: 10, fontWeight: '800' }}>Cover</Text>
                </View>
              ) : null}
              <Pressable onPress={() => setPhotos((p) => p.filter((_, j) => j !== i))} style={{ position: 'absolute', right: -6, top: -6, backgroundColor: '#fff', borderRadius: 12 }}>
                <Ionicons name="close-circle" size={24} color={colors.danger} />
              </Pressable>
            </View>
          ))}
          {photos.length < MAX_PHOTOS ? (
            <>
              <Pressable onPress={addPhotos} style={{ width: 88, height: 88, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginRight: 10 }}>
                <Ionicons name="images-outline" size={24} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700', marginTop: 2 }}>Gallery</Text>
              </Pressable>
              <Pressable onPress={takePhoto} style={{ width: 88, height: 88, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.primary, alignItems: 'center', justifyContent: 'center' }}>
                <Ionicons name="camera-outline" size={24} color={colors.primary} />
                <Text style={{ color: colors.primary, fontSize: 11, fontWeight: '700', marginTop: 2 }}>Camera</Text>
              </Pressable>
            </>
          ) : null}
        </ScrollView>
        {errors.photos ? <Text style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>{errors.photos}</Text> : <View style={{ height: 8 }} />}

        <Field label="Title" value={title} onChangeText={setTitle} maxLength={120} placeholder="e.g. Toyota Vitz 2012, good condition" error={errors.title} />

        <SelectBox label="Category" value={parent?.name} placeholder="Choose a category" onPress={() => setPick('parent')} error={errors.category ?? errors.categoryId} />
        {parent && parent.children && parent.children.length > 0 ? (
          <SelectBox label="Subcategory" value={sub?.name} placeholder="Choose a subcategory" onPress={() => setPick('sub')} error={errors.subcategory} />
        ) : null}
        <SelectBox label="Area" value={areaName} placeholder="Choose where the item is" onPress={() => setPick('area')} error={errors.area ?? errors.areaId} />

        <Field label="Price (ETB)" value={price} onChangeText={(t) => setPrice(t.replace(/\D/g, ''))} keyboardType="number-pad" placeholder="0" error={errors.price} />
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <Switch value={negotiable} onValueChange={setNegotiable} trackColor={{ true: colors.primary, false: '#cbd5e1' }} />
          <Text style={{ marginLeft: 10, color: '#334155' }}>Price is negotiable</Text>
        </View>

        <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 }}>Condition</Text>
        <View style={{ flexDirection: 'row', marginBottom: 14 }}>
          <Chip label="New" active={condition === 'new'} onPress={() => setCondition('new')} />
          <Chip label="Used" active={condition === 'used'} onPress={() => setCondition('used')} />
        </View>

        {fieldDefs.map((f) => (
          <View key={f.key}>
            {f.type === 'select' ? (
              <View style={{ marginBottom: 14 }}>
                <Text style={{ fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 }}>{f.label}{f.required ? ' *' : ''}</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
                  {(f.options ?? []).map((o) => (
                    <View key={o} style={{ marginBottom: 8 }}>
                      <Chip label={o} active={attrs[f.key] === o} onPress={() => setAttrs({ ...attrs, [f.key]: o })} />
                    </View>
                  ))}
                </View>
                {errors[`attr:${f.key}`] ? <Text style={{ color: colors.danger, fontSize: 12 }}>{errors[`attr:${f.key}`]}</Text> : null}
              </View>
            ) : (
              <Field
                label={`${f.label}${f.required ? ' *' : ''}`}
                value={attrs[f.key] ?? ''}
                onChangeText={(t) => setAttrs({ ...attrs, [f.key]: f.type === 'number' ? t.replace(/[^\d.]/g, '') : t })}
                keyboardType={f.type === 'number' ? 'numeric' : 'default'}
                error={errors[`attr:${f.key}`]}
              />
            )}
          </View>
        ))}

        <Field label="Description" value={description} onChangeText={setDescription} multiline maxLength={5000} placeholder="Describe the item: condition, what is included, why you are selling..." error={errors.description} hint={`${description.trim().length} characters (at least 5)`} />

        <Text style={{ fontSize: 16, fontWeight: '800', color: colors.text, marginBottom: 8 }}>How buyers contact you</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 14 }}>
          <Switch value={showPhone} onValueChange={setShowPhone} trackColor={{ true: colors.primary, false: '#cbd5e1' }} />
          <Text style={{ marginLeft: 10, color: '#334155', flex: 1 }}>Show my phone number{user.phone ? ` (${user.phone})` : ''}</Text>
        </View>
        <Field label="Telegram username (optional)" value={telegram} onChangeText={setTelegram} placeholder="@username" />
        <Field label="Email (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} />
        {errors.contact ? <Text style={{ color: colors.danger, fontSize: 12, marginBottom: 10 }}>{errors.contact}</Text> : null}

        <Button title="Submit for review" onPress={submit} loading={busy} style={{ marginTop: 6 }} />
        <Text style={{ color: colors.muted, fontSize: 12, textAlign: 'center', marginTop: 10 }}>
          Ads are checked automatically. Most go live within seconds.
        </Text>
      </ScrollView>

      <PickerModal
        visible={pick === 'parent'}
        title="Category"
        options={categories}
        selectedId={parent?.id}
        onClose={() => setPick(null)}
        onSelect={(o) => {
          if (o && o.id !== parent?.id) {
            setParent(o);
            setSub(null);
            setAttrs({});
          }
          setPick(null);
        }}
      />
      <PickerModal
        visible={pick === 'sub'}
        title="Subcategory"
        options={parent?.children ?? []}
        selectedId={sub?.id}
        onClose={() => setPick(null)}
        onSelect={(o) => {
          if (o) {
            setSub(o);
            setAttrs({});
          }
          setPick(null);
        }}
      />
      <PickerModal
        visible={pick === 'area'}
        title="Area"
        options={areas}
        selectedId={areaId}
        onClose={() => setPick(null)}
        onSelect={(o) => {
          if (o) setAreaId(o.id);
          setPick(null);
        }}
      />
    </SafeAreaView>
  );
}
