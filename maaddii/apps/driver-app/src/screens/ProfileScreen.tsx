import { View, Text, Pressable, ScrollView, ActivityIndicator } from 'react-native';
import { useMutation } from '@tanstack/react-query';
import { LogOut, Phone, User as UserIcon, Bike, Star } from 'lucide-react-native';
import { useAuth } from '../contexts/AuthContext';
import { api } from '../lib/api';
import { ScreenHeader } from '../components/ScreenHeader';

export default function ProfileScreen() {
  const { user, logout } = useAuth();

  const logoutMut = useMutation({
    mutationFn: async () => {
      await api.post('/auth/logout').catch(() => {});
    },
    onSuccess: logout,
  });

  const initial = user?.name?.[0]?.toUpperCase() ?? '?';

  return (
    <View style={{ flex: 1, backgroundColor: '#F8FAFC' }}>
      <ScreenHeader title="Profile" subtitle="Your rider account" />

      <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: 100 }}>
        {/* Avatar card */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 20,
            padding: 24,
            alignItems: 'center',
            borderWidth: 1,
            borderColor: '#F1F5F9',
            marginBottom: 20,
          }}
        >
          <View
            style={{
              width: 88,
              height: 88,
              borderRadius: 44,
              backgroundColor: '#E53E3E',
              alignItems: 'center',
              justifyContent: 'center',
              shadowColor: '#E53E3E',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.25,
              shadowRadius: 16,
              elevation: 6,
            }}
          >
            <Text style={{ fontSize: 36, fontWeight: '800', color: '#FFFFFF' }}>{initial}</Text>
          </View>
          <Text style={{ fontSize: 20, fontWeight: '800', color: '#0F172A', marginTop: 16, letterSpacing: -0.3 }}>
            {user?.name ?? 'Rider'}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <Phone size={14} color="#64748B" strokeWidth={1.75} />
            <Text style={{ fontSize: 14, color: '#64748B', fontWeight: '500' }}>
              {user?.phone ?? '—'}
            </Text>
          </View>
        </View>

        {/* Info rows */}
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            borderWidth: 1,
            borderColor: '#F1F5F9',
            overflow: 'hidden',
            marginBottom: 20,
          }}
        >
          <InfoRow icon={UserIcon} label="Account type" value="Rider" />
          <InfoRow icon={Bike} label="Vehicle" value="Bicycle" last />
        </View>

        {/* Sign out */}
        <Pressable
          onPress={() => logoutMut.mutate()}
          disabled={logoutMut.isPending}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            backgroundColor: '#FEF2F2',
            borderWidth: 1,
            borderColor: '#FECACA',
            paddingVertical: 14,
            borderRadius: 14,
            opacity: logoutMut.isPending ? 0.5 : 1,
          }}
        >
          {logoutMut.isPending ? (
            <ActivityIndicator color="#DC2626" size="small" />
          ) : (
            <>
              <LogOut size={16} color="#DC2626" strokeWidth={1.75} />
              <Text style={{ fontSize: 15, fontWeight: '700', color: '#DC2626' }}>Sign out</Text>
            </>
          )}
        </Pressable>

        <Text style={{ textAlign: 'center', color: '#94A3B8', fontSize: 11, marginTop: 24, fontWeight: '500' }}>
          Maaddii Driver · v1.0.0
        </Text>
      </ScrollView>
    </View>
  );
}

function InfoRow({ icon: IconComponent, label, value, last }: any) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingHorizontal: 16,
        paddingVertical: 14,
        borderBottomWidth: last ? 0 : 1,
        borderBottomColor: '#F8FAFC',
      }}
    >
      <View
        style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          backgroundColor: '#F8FAFC',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <IconComponent size={16} color="#64748B" strokeWidth={1.75} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 11, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {label}
        </Text>
        <Text style={{ fontSize: 15, fontWeight: '600', color: '#0F172A', marginTop: 2 }}>
          {value}
        </Text>
      </View>
    </View>
  );
}