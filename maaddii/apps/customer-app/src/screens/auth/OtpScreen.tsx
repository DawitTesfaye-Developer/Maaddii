import { useEffect, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/RootNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Otp'>;

export default function OtpScreen({ route }: Props) {
  const { phone, debugCode } = route.params;
  const { verifyOtp } = useAuth();
  const [code, setCode] = useState(debugCode ?? '');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (debugCode) {
      // Auto-verify in dev so tester doesn't need SMS
      submit(debugCode);
    }
  }, []);

  const submit = async (c: string) => {
    if (c.length !== 6) return;
    setLoading(true);
    try {
      await verifyOtp(phone, c);
    } catch (err: any) {
      Alert.alert('Invalid code', err.response?.data?.message ?? 'Try again');
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter code</Text>
      <Text style={styles.subtitle}>We sent a 6-digit code to {phone}</Text>

      {debugCode && (
        <Text style={styles.hint}>Dev code: {debugCode}</Text>
      )}

      <TextInput
        value={code}
        onChangeText={setCode}
        keyboardType="number-pad"
        maxLength={6}
        style={styles.input}
        placeholder="123456"
        autoFocus
      />

      <Pressable style={styles.button} onPress={() => submit(code)} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Verify</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 26, fontWeight: '700', color: '#111', textAlign: 'center' },
  subtitle: { fontSize: 14, color: '#666', textAlign: 'center', marginTop: 6, marginBottom: 12 },
  hint: { fontSize: 13, color: '#059669', textAlign: 'center', marginBottom: 16 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 16, fontSize: 24, textAlign: 'center', letterSpacing: 8, marginBottom: 16 },
  button: { backgroundColor: '#c8392b', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});