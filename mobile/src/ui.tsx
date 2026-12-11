import React, { useState } from 'react';
import {
  ActivityIndicator, FlatList, Image, KeyboardTypeOptions, Modal, Pressable, StyleSheet, Text, TextInput, useWindowDimensions, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { colors } from './theme';
import { etb, mediaUrl, timeAgo } from './format';
import type { ListingSummary } from './types';

export function Button({
  title, onPress, loading, disabled, kind = 'primary', style,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  kind?: 'primary' | 'outline' | 'danger';
  style?: object;
}) {
  const off = disabled || loading;
  const bg = kind === 'primary' ? colors.primary : kind === 'danger' ? colors.danger : 'transparent';
  const fg = kind === 'outline' ? colors.primary : '#fff';
  return (
    <Pressable
      onPress={onPress}
      disabled={off}
      style={[
        s.btn,
        { backgroundColor: bg, opacity: off ? 0.55 : 1, borderColor: kind === 'outline' ? colors.primary : bg },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={fg} /> : <Text style={[s.btnText, { color: fg }]}>{title}</Text>}
    </Pressable>
  );
}

export function Field({
  label, value, onChangeText, error, placeholder, keyboardType, multiline, maxLength, hint, editable = true, autoCapitalize, autoCorrect,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  error?: string;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  multiline?: boolean;
  maxLength?: number;
  hint?: string;
  editable?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoCorrect?: boolean;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94a3b8"
        keyboardType={keyboardType}
        multiline={multiline}
        maxLength={maxLength}
        editable={editable}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        style={[s.input, multiline && { minHeight: 110, textAlignVertical: 'top' }, !!error && { borderColor: colors.danger }]}
      />
      {error ? <Text style={s.error}>{error}</Text> : hint ? <Text style={s.hint}>{hint}</Text> : null}
    </View>
  );
}

export function Chip({ label, active, onPress }: { label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={[s.chip, active && { backgroundColor: colors.primary, borderColor: colors.primary }]}>
      <Text style={[s.chipText, active && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

export function Banner({ text, kind = 'error' }: { text: string; kind?: 'error' | 'info' }) {
  const bad = kind === 'error';
  return (
    <View style={[s.banner, { backgroundColor: bad ? '#fff1f2' : '#ecfdf5', borderColor: bad ? '#fecdd3' : '#a7f3d0' }]}>
      <Text style={{ color: bad ? '#9f1239' : '#065f46', fontSize: 13 }}>{text}</Text>
    </View>
  );
}

export function Empty({ icon, title, text }: { icon: keyof typeof Ionicons.glyphMap; title: string; text?: string }) {
  return (
    <View style={{ alignItems: 'center', padding: 32 }}>
      <Ionicons name={icon} size={44} color="#cbd5e1" />
      <Text style={{ fontSize: 16, fontWeight: '700', color: colors.text, marginTop: 10 }}>{title}</Text>
      {text ? <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 4 }}>{text}</Text> : null}
    </View>
  );
}

export function Center({ children }: { children: React.ReactNode }) {
  return <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 }}>{children}</View>;
}

// Two ads per row; each card shows the photo, the name and the price only.
export const GRID_GAP = 10;
export const gridProps = {
  numColumns: 2,
  columnWrapperStyle: { paddingHorizontal: GRID_GAP, gap: GRID_GAP, marginBottom: GRID_GAP },
} as const;

export function ListingRow({ item }: { item: ListingSummary }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const cardWidth = Math.floor((width - GRID_GAP * 3) / 2);
  const img = mediaUrl(item.coverThumbUrl);
  return (
    <Pressable
      onPress={() => router.push({ pathname: '/listing/[id]', params: { id: item.id } })}
      style={{ width: cardWidth, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: colors.border, overflow: 'hidden' }}
    >
      {img ? (
        <Image source={{ uri: img }} style={{ width: '100%', height: cardWidth * 0.8, backgroundColor: '#f1f5f9' }} />
      ) : (
        <View style={{ width: '100%', height: cardWidth * 0.8, backgroundColor: '#f1f5f9', alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name="image-outline" size={30} color="#cbd5e1" />
        </View>
      )}
      <View style={{ padding: 10 }}>
        <Text numberOfLines={2} style={{ fontSize: 14, fontWeight: '600', color: colors.text, minHeight: 36 }}>{item.title}</Text>
        <Text numberOfLines={1} style={{ fontSize: 15, fontWeight: '800', color: colors.primaryDark, marginTop: 4 }}>{etb(item.priceEtb)}</Text>
      </View>
    </Pressable>
  );
}

export function PickerModal<T extends { id: string; name: string }>({
  visible, title, options, selectedId, onSelect, onClose, allowClear,
}: {
  visible: boolean;
  title: string;
  options: T[];
  selectedId?: string;
  onSelect: (o: T | null) => void;
  onClose: () => void;
  allowClear?: boolean;
}) {
  const [q, setQ] = useState('');
  const list = options.filter((o) => o.name.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: 40 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 8 }}>
          <Text style={{ flex: 1, fontSize: 18, fontWeight: '800', color: colors.text }}>{title}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Ionicons name="close" size={26} color={colors.text} />
          </Pressable>
        </View>
        {options.length > 8 ? (
          <TextInput
            value={q}
            onChangeText={setQ}
            placeholder="Search"
            placeholderTextColor="#94a3b8"
            style={[s.input, { marginHorizontal: 16, marginBottom: 8 }]}
          />
        ) : null}
        <FlatList
          data={list}
          keyExtractor={(o) => o.id}
          ListHeaderComponent={
            allowClear ? (
              <Pressable
                style={s.opt}
                onPress={() => {
                  onSelect(null);
                  setQ('');
                }}
              >
                <Text style={{ fontSize: 16, color: colors.muted }}>Any</Text>
              </Pressable>
            ) : null
          }
          renderItem={({ item }) => (
            <Pressable
              style={s.opt}
              onPress={() => {
                onSelect(item);
                setQ('');
              }}
            >
              <Text style={{ fontSize: 16, color: colors.text, flex: 1 }}>{item.name}</Text>
              {item.id === selectedId ? <Ionicons name="checkmark" size={20} color={colors.primary} /> : null}
            </Pressable>
          )}
        />
      </View>
    </Modal>
  );
}

export function SelectBox({ label, value, placeholder, onPress, error }: {
  label: string; value?: string; placeholder: string; onPress: () => void; error?: string;
}) {
  return (
    <View style={{ marginBottom: 14 }}>
      <Text style={s.label}>{label}</Text>
      <Pressable onPress={onPress} style={[s.input, { flexDirection: 'row', alignItems: 'center' }, !!error && { borderColor: colors.danger }]}>
        <Text style={{ flex: 1, fontSize: 16, color: value ? colors.text : '#94a3b8' }}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color={colors.muted} />
      </Pressable>
      {error ? <Text style={s.error}>{error}</Text> : null}
    </View>
  );
}

const s = StyleSheet.create({
  btn: { borderRadius: 12, paddingVertical: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  btnText: { fontSize: 16, fontWeight: '700' },
  label: { fontSize: 13, fontWeight: '700', color: '#334155', marginBottom: 6 },
  input: {
    borderWidth: 1, borderColor: colors.border, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 11,
    fontSize: 16, color: colors.text, backgroundColor: '#fff',
  },
  error: { color: colors.danger, fontSize: 12, marginTop: 4 },
  hint: { color: colors.muted, fontSize: 12, marginTop: 4 },
  chip: {
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, borderWidth: 1, borderColor: colors.border,
    backgroundColor: '#fff', marginRight: 8,
  },
  chipText: { fontSize: 13, fontWeight: '600', color: '#334155' },
  banner: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 12 },
  row: {
    flexDirection: 'row', backgroundColor: '#fff', padding: 10, borderRadius: 12, marginHorizontal: 12,
    marginBottom: 10, borderWidth: 1, borderColor: colors.border,
  },
  thumb: { width: 96, height: 96, borderRadius: 8, backgroundColor: '#f1f5f9' },
  opt: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#f1f5f9' },
});
