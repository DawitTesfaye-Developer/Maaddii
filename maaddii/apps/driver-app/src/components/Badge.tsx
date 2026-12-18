import { View, Text } from 'react-native';

type Tone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const TONES: Record<Tone, { bg: string; text: string; dot: string }> = {
  neutral: { bg: '#F1F5F9', text: '#475569', dot: '#94A3B8' },
  success: { bg: '#ECFDF5', text: '#059669', dot: '#10B981' },
  warning: { bg: '#FEF3C7', text: '#B45309', dot: '#F59E0B' },
  danger:  { bg: '#FEF2F2', text: '#DC2626', dot: '#EF4444' },
  info:    { bg: '#EFF6FF', text: '#2563EB', dot: '#3B82F6' },
};

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: string }) {
  const t = TONES[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 5,
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
        backgroundColor: t.bg,
      }}
    >
      <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: t.dot }} />
      <Text
        style={{
          fontSize: 10,
          fontWeight: '800',
          color: t.text,
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        {children}
      </Text>
    </View>
  );
}

export function orderStatusTone(status: string): Tone {
  if (['delivered', 'completed'].includes(status)) return 'success';
  if (status === 'cancelled') return 'danger';
  if (status === 'pending') return 'warning';
  return 'info';
}