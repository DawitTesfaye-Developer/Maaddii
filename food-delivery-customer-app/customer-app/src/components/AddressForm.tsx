import * as Location from 'expo-location';
import { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useCreateAddress } from '../hooks/queries';
import { colors, spacing } from '../theme';

/** Saves the current GPS position with a typed address text. */
export function AddressForm({ onSaved }: { onSaved?: (id: number) => void }) {
  const [label, setLabel] = useState('Home');
  const [text, setText] = useState('');
  const create = useCreateAddress();

  const save = async () => {
    if (!text.trim()) return Alert.alert('Please enter your address, building or landmark');
    const perm = await Location.requestForegroundPermissionsAsync();
    if (perm.status !== 'granted') return Alert.alert('Location permission is needed to place your order');
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    create.mutate(
      { label: label.trim() || 'Home', address: text.trim(), lat: pos.coords.latitude, lng: pos.coords.longitude },
      { onSuccess: (a) => onSaved?.(a.id), onError: (e) => Alert.alert('Could not save', e.message) },
    );
  };

  return (
    <View style={styles.box}>
      <Text style={styles.h}>Add delivery address</Text>
      <TextInput style={styles.input} value={label} onChangeText={setLabel} placeholder="Label (Home, Work)" />
      <TextInput style={[styles.input, { height: 70 }]} multiline value={text} onChangeText={setText}
        placeholder="Street, building, floor, landmark" />
      <Pressable style={styles.btn} onPress={save} disabled={create.isPending}>
        {create.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Use my current location & save</Text>}
      </Pressable>
      <Text style={styles.hint}>Stand at the delivery spot so the driver can find you.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { backgroundColor: colors.surface, borderRadius: 14, padding: spacing.md, gap: spacing.sm },
  h: { fontWeight: '700', fontSize: 16 },
  input: { backgroundColor: '#fff', borderRadius: 10, padding: 12, borderWidth: 1, borderColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: 10, padding: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  hint: { color: colors.muted, fontSize: 12 },
});
