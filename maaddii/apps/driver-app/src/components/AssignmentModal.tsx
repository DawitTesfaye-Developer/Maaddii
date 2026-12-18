import { useEffect, useState } from 'react';
import { View, Text, Modal, Pressable, StyleSheet, ActivityIndicator } from 'react-native';

type AssignedOrder = {
  order_id: string;
  expires_in_seconds?: number;
  merchant: { name: string };
  delivery_address: { landmark: string };
  customer: { name: string };
  delivery_fee: number;
};

type Props = {
  order: AssignedOrder | null;
  onAccept: () => Promise<void>;
  onDecline: () => Promise<void>;
  onTimeout: () => void;
};

export default function AssignmentModal({ order, onAccept, onDecline, onTimeout }: Props) {
  const [seconds, setSeconds] = useState(30);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!order) { setSeconds(30); return; }
    setSeconds(order.expires_in_seconds ?? 30);
    const t = setInterval(() => setSeconds((s) => {
      if (s <= 1) { clearInterval(t); onTimeout(); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [order?.order_id]);

  const accept = async () => { setBusy(true); try { await onAccept(); } finally { setBusy(false); } };
  const decline = async () => { setBusy(true); try { await onDecline(); } finally { setBusy(false); } };

   return (
    <Modal visible={!!order} animationType="fade" transparent>
      <View style={styles.overlay}>
        {order && (
          <View style={styles.card}>
            {/* Pulsing Timer */}
            <View style={styles.timerRow}>
              <Text style={styles.timerText}>{seconds}s</Text>
            </View>

            <Text style={styles.title}>New Delivery Offer</Text>
            
            <View style={styles.detailsBox}>
              <View style={styles.detailRow}>
                <Text style={styles.detailIcon}>🏪</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailLabel}>PICKUP</Text>
                  <Text style={styles.detailText} numberOfLines={1}>{order.merchant.name}</Text>
                </View>
              </View>
              <View style={styles.divider} />
              <View style={styles.detailRow}>
                <Text style={styles.detailIcon}>📍</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.detailLabel}>DROP-OFF</Text>
                  <Text style={styles.detailText} numberOfLines={1}>{order.delivery_address.landmark}</Text>
                </View>
              </View>
            </View>

            <View style={styles.payoutBox}>
              <Text style={styles.payoutLabel}>Estimated Earnings</Text>
              <Text style={styles.payoutAmount}>{order.delivery_fee.toFixed(0)} <Text style={{fontSize: 20}}>ETB</Text></Text>
            </View>

            <View style={styles.actions}>
              <Pressable style={[styles.declineBtn, busy && styles.disabled]} disabled={busy} onPress={decline}>
                <Text style={styles.declineText}>Ignore</Text>
              </Pressable>
              <Pressable style={[styles.acceptBtn, busy && styles.disabled]} disabled={busy} onPress={accept}>
                {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.acceptText}>Accept Offer</Text>}
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(26, 32, 44, 0.85)', justifyContent: 'center', padding: 20 },
  card: { backgroundColor: '#FFF', borderRadius: 32, padding: 24, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 20, elevation: 10 },
  
  timerRow: { alignItems: 'center', marginBottom: 16 },
  timerText: { fontSize: 48, fontWeight: '900', color: '#E53E3E', fontVariant: ['tabular-nums'] },
  
  title: { fontSize: 22, fontWeight: '800', color: '#1A202C', textAlign: 'center', marginBottom: 24 },
  
  detailsBox: { backgroundColor: '#F8FAFC', borderRadius: 20, padding: 20, marginBottom: 24 },
  detailRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
  detailIcon: { fontSize: 20, marginRight: 12 },
  detailLabel: { fontSize: 10, fontWeight: '800', color: '#94A3B8', letterSpacing: 1, marginBottom: 2 },
  detailText: { fontSize: 16, fontWeight: '700', color: '#1A202C' },
  divider: { height: 1, backgroundColor: '#E2E8F0', marginVertical: 8, marginLeft: 36 },

  payoutBox: { alignItems: 'center', backgroundColor: '#F0FDF4', padding: 20, borderRadius: 20, marginBottom: 24, borderWidth: 1, borderColor: '#BBF7D0' },
  payoutLabel: { fontSize: 12, fontWeight: '700', color: '#166534', textTransform: 'uppercase', marginBottom: 4 },
  payoutAmount: { fontSize: 36, fontWeight: '900', color: '#15803D' },

  actions: { flexDirection: 'row', gap: 12 },
  declineBtn: { flex: 1, backgroundColor: '#F1F5F9', paddingVertical: 18, borderRadius: 16, alignItems: 'center' },
  declineText: { color: '#64748B', fontWeight: '700', fontSize: 16 },
  acceptBtn: { flex: 2, backgroundColor: '#E53E3E', paddingVertical: 18, borderRadius: 16, alignItems: 'center', shadowColor: '#E53E3E', shadowOpacity: 0.3, shadowRadius: 10, elevation: 4 },
  acceptText: { color: '#FFF', fontWeight: '800', fontSize: 16 },
  disabled: { opacity: 0.5 },
});