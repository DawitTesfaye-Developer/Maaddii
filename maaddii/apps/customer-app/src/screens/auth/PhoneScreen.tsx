import { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { useAuth } from '../../contexts/AuthContext';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../../navigation/RootNavigator';

type Props = NativeStackScreenProps<AuthStackParamList, 'Phone'>;

export default function PhoneScreen({ navigation }: Props) {
  const { requestOtp } = useAuth();
  const [phone, setPhone] = useState('+251');
  const [loading, setLoading] = useState(false);

  const onContinue = async () => {
    if (!/^\+251[0-9]{9}$/.test(phone)) {
      Alert.alert('Invalid phone', 'Use format +2519XXXXXXXX');
      return;
    }
    setLoading(true);
    try {
      const { debug_code } = await requestOtp(phone);
      navigation.navigate('Otp', { phone, debugCode: debug_code });
    } catch (err: any) {
      Alert.alert('Failed', err.response?.data?.message ?? 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Maaddii</Text>
      <Text style={styles.subtitle}>Enter your phone to start ordering</Text>

      <TextInput
        value={phone}
        onChangeText={setPhone}
        keyboardType="phone-pad"
        style={styles.input}
        placeholder="+251911000000"
        autoFocus
      />

      <Pressable style={styles.button} onPress={onContinue} disabled={loading}>
        {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Continue</Text>}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, justifyContent: 'center', backgroundColor: '#fff' },
  title: { fontSize: 36, fontWeight: '800', color: '#c8392b', textAlign: 'center' },
  subtitle: { fontSize: 15, color: '#666', textAlign: 'center', marginTop: 8, marginBottom: 32 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 16, fontSize: 18, marginBottom: 16 },
  button: { backgroundColor: '#c8392b', paddingVertical: 16, borderRadius: 12, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});