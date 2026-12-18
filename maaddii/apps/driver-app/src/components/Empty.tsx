import { View, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

export function Empty({
  icon: IconComponent,
  title,
  description,
}: {
  icon: LucideIcon;
  title: string;
  description?: string;
}) {
  return (
    <View style={{ alignItems: 'center', paddingTop: 64, paddingHorizontal: 40 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: 16,
          backgroundColor: '#F1F5F9',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
        }}
      >
        <IconComponent size={24} color="#94A3B8" strokeWidth={1.75} />
      </View>
      <Text style={{ fontSize: 17, fontWeight: '700', color: '#0F172A' }}>{title}</Text>
      {description && (
        <Text style={{ fontSize: 14, color: '#64748B', marginTop: 4, textAlign: 'center' }}>
          {description}
        </Text>
      )}
    </View>
  );
}