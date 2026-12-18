import { View, Text } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

export function StatCard({
  icon: IconComponent,
  label,
  value,
  unit,
  tone = 'default',
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  unit?: string;
  tone?: 'default' | 'success' | 'brand';
}) {
  const colors = {
    default: { value: '#0F172A', icon: '#64748B', bg: '#FFFFFF' },
    success: { value: '#059669', icon: '#10B981', bg: '#FFFFFF' },
    brand:   { value: '#E53E3E', icon: '#E53E3E', bg: '#FFFFFF' },
  }[tone];

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg,
        borderRadius: 16,
        padding: 16,
        borderWidth: 1,
        borderColor: '#F1F5F9',
        shadowColor: '#0F172A',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.03,
        shadowRadius: 4,
        elevation: 1,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        <IconComponent size={14} color={colors.icon} strokeWidth={1.75} />
        <Text
          style={{
            fontSize: 10,
            fontWeight: '700',
            color: '#64748B',
            textTransform: 'uppercase',
            letterSpacing: 0.6,
          }}
        >
          {label}
        </Text>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
        <Text style={{ fontSize: 28, fontWeight: '800', color: colors.value, letterSpacing: -0.5 }}>
          {value}
        </Text>
        {unit && (
          <Text style={{ fontSize: 12, fontWeight: '600', color: '#94A3B8' }}>{unit}</Text>
        )}
      </View>
    </View>
  );
}