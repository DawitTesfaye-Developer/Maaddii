import { useState } from 'react';
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../../src/lib/api';
import { useAuth } from '../../src/store/auth';
import { colors, spacing } from '../../src/theme';
import type { User } from '../../src/types';

export default function Login() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [busy, setBusy] = useState(false);
  const setSession = useAuth((s) => s.setSession);

  const normalized = phone.replace(/[\s-]/g, '');

  const requestCode = async () => {
    setBusy(true);
    try {
      await api('/auth/otp/request', { method: 'POST', body: { phone: normalized } });
      setStep('code');
    } catch (e: any) {
      Alert.alert('Could not send code', e.message);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    try {
      const res = await api<{ token: string; user: User }>('/auth/otp/verify', {
        method: 'POST', body: { phone: normalized, code },
      });
      if (res.user.role !== 'customer') {
        return Alert.alert('Wrong app', 'This account is not a customer account.');
      }
      setSession(res.token, res.user); // AuthGate redirects to the tabs
    } catch (e: any) {
      Alert.alert('Verification failed', e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Text style={styles.logo}>🍔</Text>
      <Text style={styles.title}>Hungry? Let's fix that.</Text>
      <Text style={styles.sub}>{step === 'phone' ? 'Enter your phone number with country code' : `Enter the 6-digit code sent to ${normalized}`}</Text>

      {step === 'phone' ? (
        <TextInput style={styles.input} placeholder="+1 555 000 0000" keyboardType="phone-pad" autoFocus
          value={phone} onChangeText={setPhone} />
      ) : (
        <TextInput style={[styles.input, { letterSpacing: 8, textAlign: 'center', fontSize: 24 }]}
          placeholder="••••••" keyboardType="number-pad" maxLength={6} autoFocus value={code} onChangeText={setCode} />
      )}

      <Pressable
        style={[styles.btn, busy && { opacity: 0.6 }]}
        disabled={busy || (step === 'phone' ? normalized.length < 8 : code.length !== 6)}
        onPress={step === 'phone' ? requestCode : verify}
      >
        {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>{step === 'phone' ? 'Send code' : 'Verify & continue'}</Text>}
      </Pressable>

      {step === 'code' && (
        <Pressable onPress={() => { setStep('phone'); setCode(''); }}>
          <Text style={styles.link}>Use a different number</Text>
        </Pressable>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: spacing.lg, gap: spacing.md, backgroundColor: colors.bg },
  logo: { fontSize: 56, textAlign: 'center' },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', color: colors.text },
  sub: { textAlign: 'center', color: colors.muted },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 16, fontSize: 18 },
  btn: { backgroundColor: colors.primary, borderRadius: 12, padding: 16, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  link: { color: colors.primary, textAlign: 'center', fontWeight: '600' },
});
