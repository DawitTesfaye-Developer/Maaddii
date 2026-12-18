import { Pressable, Text, ActivityIndicator, View } from 'react-native';
import type { LucideIcon } from 'lucide-react-native';

type Variant = 'primary' | 'secondary' | 'danger' | 'success';

const VARIANTS: Record<Variant, { bg: string; text: string; border?: string }> = {
  primary:   { bg: '#E53E3E', text: '#FFFFFF' },
  secondary: { bg: '#FFFFFF', text: '#0F172A', border: '#E2E8F0' },
  danger:    { bg: '#FEF2F2', text: '#DC2626', border: '#FECACA' },
  success:   { bg: '#059669', text: '#FFFFFF' },
};

export function Button({
  variant = 'primary',
  icon: IconComponent,
  label,
  onPress,
  loading,
  disabled,
  fullWidth,
}: {
  variant?: Variant;
  icon?: LucideIcon;
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}) {
  const v = VARIANTS[variant];
  const isDisabled = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        backgroundColor: v.bg,
        paddingVertical: 14,
        paddingHorizontal: 20,
        borderRadius: 14,
        borderWidth: v.border ? 1 : 0,
        borderColor: v.border,
        opacity: isDisabled ? 0.5 : 1,
        width: fullWidth ? '100%' : undefined,
      }}
    >
      {loading ? (
        <ActivityIndicator color={v.text} size="small" />
      ) : (
        <>
          {IconComponent && <IconComponent size={16} color={v.text} strokeWidth={2} />}
          <Text style={{ color: v.text, fontWeight: '700', fontSize: 15 }}>{label}</Text>
        </>
      )}
    </Pressable>
  );
}