import React, { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { api, ApiError } from '../src/api';
import { useAuth } from '../src/auth';
import { useLookups } from '../src/lookups';
import { isProfileComplete } from '../src/profile';
import { colors } from '../src/theme';
import { Banner, Button, Field, PickerModal, SelectBox } from '../src/ui';

// Shown once after a new customer signs in. Name and area are required.
export default function ProfileSetup() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const { areas } = useLookups();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [areaId, setAreaId] = useState<string | undefined>();
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      setName(user.name ?? '');
      setEmail(user.email ?? '');
      setAreaId(user.areaId ?? undefined);
    }
  }, [user?.id]);

  const save = async () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Please enter your name (at least 2 letters)';
    if (!areaId) e.areaId = 'Please choose your area';
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) e.email = 'Enter a valid email or leave it empty';
    setErrors(e);
    setError(null);
    if (Object.keys(e).length > 0) return;
    setBusy(true);
    try {
      await api.updateMe({ name: name.trim(), email: email.trim() ? email.trim() : null, areaId: areaId! });
      await refresh();
      router.replace('/');
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fields ?? {});
        setError(err.message);
      } else {
        setError('Something went wrong. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  const already = isProfileComplete(user);

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: '900', color: colors.text }}>Welcome to Cone</Text>
        <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 20 }}>
          Tell us your name and where you are in Addis Ababa. Buyers see your name and area on your ads.
        </Text>
        {error ? <Banner text={error} /> : null}
        <Field label="Your name *" value={name} onChangeText={setName} placeholder="e.g. Abebe Kebede" maxLength={80} error={errors.name} />
        <SelectBox
          label="Your area *"
          value={areas.find((a) => a.id === areaId)?.name}
          placeholder="Choose your area"
          onPress={() => setPicking(true)}
          error={errors.areaId}
        />
        <Field label="Email (optional)" value={email} onChangeText={setEmail} keyboardType="email-address" error={errors.email} />
        <Button title={already ? 'Save' : 'Continue'} onPress={save} loading={busy} style={{ marginTop: 6 }} />
      </ScrollView>
      <PickerModal
        visible={picking}
        title="Your area"
        options={areas}
        selectedId={areaId}
        onClose={() => setPicking(false)}
        onSelect={(o) => {
          if (o) setAreaId(o.id);
          setPicking(false);
        }}
      />
    </KeyboardAvoidingView>
  );
}
