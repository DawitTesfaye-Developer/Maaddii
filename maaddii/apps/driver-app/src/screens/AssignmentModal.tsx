import { useEffect, useState } from 'react';
import { View, Text, Modal, Pressable, ActivityIndicator } from 'react-native';
import { Store, MapPin, X, Check } from 'lucide-react-native';
import type { AssignedOrder } from '../lib/types';

export default function AssignmentModal({
  order, onAccept, onDecline, onTimeout,
}: {
  order: AssignedOrder | null;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
  onTimeout: () => void;
}) {
  const [seconds, setSeconds] = useState(30);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!order) { setSeconds(30); return; }
    setSeconds(order.expires_in_seconds ?? 30);
    const t = setInterval(() => {
      setSeconds((s) => {
        if (s <= 1) { clearInterval(t); onTimeout(); return 0; }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(t);
  }, [order?.order_id]);

  const accept = async () => { setBusy(true); try { await onAccept(); } finally { setBusy(false); } };
  const decline = async () => { setBusy(true); try { await onDecline(); } finally { setBusy(false); } };

  const pct = Math.max(0, (seconds / 30) * 100);
  const urgent = seconds <= 10;

  return (
    <Modal visible={!!order} animationType="slide" transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(15,23,42,0.9)', justifyContent: 'flex-end' }}>
        {order && (
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderTopLeftRadius: 28,
              borderTopRightRadius: 28,
              padding: 24,
              paddingBottom: 40,
            }}
          >
            {/* Countdown ring */}
            <View style={{ alignItems: 'center', marginBottom: 20 }}>
              <View
                style={{
                  width: 88,
                  height: 88,
                  borderRadius: 44,
                  borderWidth: 6,
                  borderColor: urgent ? '#E53E3E' : '#F1F5F9',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Text
                  style={{
                    fontSize: 32,
                    fontWeight: '900',
                    color: urgent ? '#E53E3E' : '#0F172A',
                    fontVariant: ['tabular-nums'],
                  }}
                >
                  {seconds}
                </Text>
                <Text style={{ fontSize: 10, fontWeight: '700', color: '#94A3B8', letterSpacing: 1, marginTop: -2 }}>
                  SECONDS
                </Text>
              </View>
            </View>

            <Text style={{ fontSize: 22, fontWeight: '800', color: '#0F172A', textAlign: 'center', marginBottom: 24, letterSpacing: -0.3 }}>
              New delivery offer
            </Text>

            {/* Details */}
            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: 16,
                padding: 16,
                marginBottom: 20,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 40, height: 40, borderRadius: 12,
                    backgroundColor: '#EFF6FF',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <Store size={18} color="#3B82F6" strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.8 }}>
                    PICKUP
                  </Text>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 }} numberOfLines={1}>
                    {order.merchant.name}
                  </Text>
                </View>
              </View>

              <View style={{ height: 1, backgroundColor: '#E2E8F0', marginVertical: 12, marginLeft: 52 }} />

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <View
                  style={{
                    width: 40, height: 40, borderRadius: 12,
                    backgroundColor: '#FEF2F2',
                    alignItems: 'center', justifyContent: 'center',
                  }}
                >
                  <MapPin size={18} color="#E53E3E" strokeWidth={1.75} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 0.8 }}>
                    DROP-OFF
                  </Text>
                  <Text style={{ fontSize: 15, fontWeight: '700', color: '#0F172A', marginTop: 2 }} numberOfLines={1}>
                    {order.delivery_address.landmark}
                  </Text>
                </View>
              </View>
            </View>

            {/* Payout */}
            <View
              style={{
                backgroundColor: '#ECFDF5',
                borderRadius: 16,
                padding: 20,
                alignItems: 'center',
                marginBottom: 24,
                borderWidth: 1,
                borderColor: '#A7F3D0',
              }}
            >
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#059669', textTransform: 'uppercase', letterSpacing: 0.8 }}>
                Estimated earnings
              </Text>
              <Text style={{ fontSize: 40, fontWeight: '900', color: '#059669', letterSpacing: -1, marginTop: 4 }}>
                {order.delivery_fee.toFixed(0)}
                <Text style={{ fontSize: 18, fontWeight: '700' }}> ETB</Text>
              </Text>
            </View>

            {/* Buttons */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Pressable
                onPress={decline}
                disabled={busy}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 16,
                  borderRadius: 14,
                  backgroundColor: '#F1F5F9',
                  opacity: busy ? 0.5 : 1,
                }}
              >
                <X size={16} color="#64748B" strokeWidth={2} />
                <Text style={{ fontSize: 15, fontWeight: '700', color: '#64748B' }}>Decline</Text>
              </Pressable>

              <Pressable
                onPress={accept}
                disabled={busy}
                style={{
                  flex: 2,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  paddingVertical: 16,
                  borderRadius: 14,
                  backgroundColor: '#E53E3E',
                  opacity: busy ? 0.5 : 1,
                }}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <>
                    <Check size={18} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={{ fontSize: 15, fontWeight: '800', color: '#FFFFFF' }}>Accept delivery</Text>
                  </>
                )}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}