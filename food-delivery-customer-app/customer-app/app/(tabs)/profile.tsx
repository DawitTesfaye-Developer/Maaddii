import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { api } from '../../src/lib/api';
import { useAuth } from '../../src/store/auth';
import { colors, spacing } from '../../src/theme';
import type { User } from '../../src/types';

export default function Profile() {
  const { user, setUser, clear } = useAuth();
  const [name, setName] = useState(user?.name ?? '');
  const qc = useQueryClient();

  const save = async () => {
    try {
      setUser(await api<User>('/me', { method: 'PATCH', body: { name } }));
      Alert.alert('Saved');
    } catch (e: any) {
      Alert.alert('Could not save', e.message);
    }
  };

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch {}
    qc.clear();
    clear(); // AuthGate sends you to login
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Profile</Text>
      <Text style={styles.muted}>{user?.phone}</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Your name" />
      <Pressable style={styles.btn} onPress={save}><Text style={styles.btnText}>Save</Text></Pressable>
      <Pressable onPress={logout}><Text style={styles.logout}>Log out</Text></Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: spacing.md, paddingTop: 56, gap: spacing.md, backgroundColor: colors.bg },
  title: { fontSize: 26, fontWeight: '800' },
  muted: { color: colors.muted },
  input: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, padding: 14, fontSize: 16 },
  btn: { backgroundColor: colors.primary, borderRadius: 12, padding: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700' },
  logout: { color: colors.danger, fontWeight: '700', textAlign: 'center', marginTop: spacing.md },
});
