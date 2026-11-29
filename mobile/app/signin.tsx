import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ApiError } from '../src/api';
import { useAuth } from '../src/auth';
import { colors } from '../src/theme';
import { Banner, Button, Field } from '../src/ui';

export default function SignIn() {
  const router = useRouter();
  const { requestCode, verifyCode } = useAuth();
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const fail = (e: unknown) => {
    if (e instanceof ApiError) {
      setError(e.message);
      setFieldErrors(e.fields ?? {});
    } else {
      setError('Something went wrong. Please try again.');
    }
  };

  const sendCode = async () => {
    setError(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await requestCode(phone.trim());
      setStep('code');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const confirm = async () => {
    setError(null);
    setFieldErrors({});
    setBusy(true);
    try {
      await verifyCode(phone.trim(), code.trim(), consent);
      if (router.canGoBack()) router.back();
      else router.replace('/');
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
        <Text style={{ fontSize: 24, fontWeight: '900', color: colors.text }}>
          {step === 'phone' ? 'Your phone number' : 'Enter the code'}
        </Text>
        <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 20 }}>
          {step === 'phone'
            ? 'We send a 6-digit code by SMS. No password needed.'
            : `We sent a 6-digit code to ${phone}.`}
        </Text>
        {error ? <Banner text={error} /> : null}

        {step === 'phone' ? (
          <>
            <Field label="Phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="09XXXXXXXX" error={fieldErrors.phone} />
            <Button title="Send code" onPress={sendCode} loading={busy} disabled={phone.trim().length < 9} />
          </>
        ) : (
          <>
            <Field label="6-digit code" value={code} onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))} keyboardType="number-pad" placeholder="123456" error={fieldErrors.code} />
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
              <Switch value={consent} onValueChange={setConsent} trackColor={{ true: colors.primary, false: '#cbd5e1' }} />
              <Text style={{ flex: 1, marginLeft: 10, color: '#334155', fontSize: 13 }}>
                I agree to the Cone terms and privacy policy. (Needed only the first time you sign in.)
              </Text>
            </View>
            {fieldErrors.consent ? <Text style={{ color: colors.danger, fontSize: 12, marginBottom: 8 }}>Please accept the terms to create your account.</Text> : null}
            <Button title="Sign in" onPress={confirm} loading={busy} disabled={code.length !== 6} style={{ marginTop: 10 }} />
            <Pressable onPress={() => { setStep('phone'); setCode(''); setError(null); }} style={{ alignItems: 'center', padding: 16 }}>
              <Text style={{ color: colors.primaryDark, fontWeight: '600' }}>Use a different number or resend code</Text>
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
