import React, { useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { api, ApiError } from '../../src/api';
import { useAuth } from '../../src/auth';
import { API_URL } from '../../src/config';
import { colors } from '../../src/theme';
import { Banner, Button, Field } from '../../src/ui';

export default function Account() {
  const router = useRouter();
  const { user, loading, logout, refresh } = useAuth();
  const [name, setName] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'error' | 'info' } | null>(null);

  useEffect(() => {
    setName(user?.name ?? '');
  }, [user?.name]);

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      await api.updateMe({ name: name.trim() });
      await refresh();
      setMsg({ text: 'Saved.', kind: 'info' });
    } catch (e) {
      setMsg({ text: e instanceof ApiError ? e.message : 'Could not save.', kind: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const askDelete = () =>
    Alert.alert('Delete account?', 'We will start deleting your account and ads. This cannot be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Request deletion',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.requestDeletion();
            setMsg({ text: 'Deletion requested. We will confirm by email.', kind: 'info' });
          } catch (e) {
            setMsg({ text: e instanceof ApiError ? e.message : 'Could not send the request.', kind: 'error' });
          }
        },
      },
    ]);

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: colors.bg }}>
      <ScrollView contentContainerStyle={{ padding: 16 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 22, fontWeight: '900', color: colors.text, marginBottom: 16 }}>Account</Text>
        {loading ? null : !user ? (
          <View>
            <Text style={{ color: colors.muted, marginBottom: 14 }}>Sign in to post ads, save favourites and manage your listings.</Text>
            <Button title="Sign in with email" onPress={() => router.push('/signin')} />
          </View>
        ) : (
          <View>
            {msg ? <Banner text={msg.text} kind={msg.kind} /> : null}
            <Text style={{ color: colors.muted, marginBottom: 14 }}>Signed in as {user.email ?? user.phone}</Text>
            <Field label="Your name" value={name} onChangeText={setName} placeholder="Shown to buyers" />
            <Button title="Save name" onPress={save} loading={saving} disabled={name.trim() === (user.name ?? '')} />
            <Pressable
              onPress={() => router.push('/my-listings')}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 18, marginTop: 10, borderTopWidth: 1, borderTopColor: colors.border }}
            >
              <Ionicons name="list-outline" size={22} color={colors.primaryDark} />
              <Text style={{ flex: 1, marginLeft: 12, fontSize: 16, fontWeight: '600', color: colors.text }}>My ads</Text>
              <Ionicons name="chevron-forward" size={20} color={colors.muted} />
            </Pressable>
            <Button title="Sign out" kind="outline" onPress={logout} />
            <Pressable onPress={askDelete} style={{ alignItems: 'center', padding: 18 }}>
              <Text style={{ color: colors.danger, fontWeight: '600' }}>Delete my account</Text>
            </Pressable>
          </View>
        )}
        <Text style={{ color: '#94a3b8', fontSize: 11, marginTop: 24 }}>Server: {API_URL}</Text>
      </ScrollView>
    </SafeAreaView>
  );
}
