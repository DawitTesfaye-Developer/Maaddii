import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { money } from '../lib/format';
import { colors, spacing } from '../theme';
import type { Addon, MenuItem } from '../types';

interface Props {
  item: MenuItem | null;
  onClose: () => void;
  onAdd: (item: MenuItem, addons: Addon[], quantity: number) => void;
}

/** Bottom sheet for choosing add-ons and quantity. Server re-validates min/max on checkout. */
export function ItemModal({ item, onClose, onAdd }: Props) {
  const [selected, setSelected] = useState<Record<number, number[]>>({}); // groupId -> addonIds
  const [qty, setQty] = useState(1);

  const chosen = useMemo(
    () => item?.addon_groups.flatMap((g) => g.addons.filter((a) => selected[g.id]?.includes(a.id))) ?? [],
    [item, selected],
  );

  if (!item) return null;

  const toggle = (groupId: number, addonId: number, max: number) =>
    setSelected((s) => {
      const cur = s[groupId] ?? [];
      if (cur.includes(addonId)) return { ...s, [groupId]: cur.filter((i) => i !== addonId) };
      if (max === 1) return { ...s, [groupId]: [addonId] };            // radio behaviour
      if (cur.length >= max) return s;
      return { ...s, [groupId]: [...cur, addonId] };
    });

  const valid = item.addon_groups.every((g) => (selected[g.id]?.length ?? 0) >= g.min_select);
  const total = (item.price + chosen.reduce((s, a) => s + a.price, 0)) * qty;

  const close = () => { setSelected({}); setQty(1); onClose(); };

  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        <Text style={styles.title}>{item.name}</Text>
        {!!item.description && <Text style={styles.muted}>{item.description}</Text>}

        <ScrollView style={{ maxHeight: 320 }}>
          {item.addon_groups.map((g) => (
            <View key={g.id} style={{ marginTop: spacing.md }}>
              <Text style={styles.group}>
                {g.name}{' '}
                <Text style={styles.muted}>
                  {g.min_select > 0 ? `(choose ${g.min_select === g.max_select ? g.min_select : `${g.min_select}-${g.max_select}`})` : `(optional, up to ${g.max_select})`}
                </Text>
              </Text>
              {g.addons.map((a) => {
                const on = selected[g.id]?.includes(a.id);
                return (
                  <Pressable key={a.id} style={styles.option} onPress={() => toggle(g.id, a.id, g.max_select)}>
                    <Text style={[styles.optionText, on && { color: colors.primary, fontWeight: '700' }]}>
                      {on ? '● ' : '○ '}{a.name}
                    </Text>
                    <Text style={styles.muted}>{a.price ? `+${money(a.price)}` : 'Free'}</Text>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </ScrollView>

        <View style={styles.row}>
          <View style={styles.stepper}>
            <Pressable onPress={() => setQty(Math.max(1, qty - 1))}><Text style={styles.step}>−</Text></Pressable>
            <Text style={styles.qty}>{qty}</Text>
            <Pressable onPress={() => setQty(qty + 1)}><Text style={styles.step}>+</Text></Pressable>
          </View>
          <Pressable
            disabled={!valid}
            style={[styles.addBtn, !valid && { opacity: 0.4 }]}
            onPress={() => { onAdd(item, chosen, qty); close(); }}
          >
            <Text style={styles.addText}>Add · {money(total)}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { backgroundColor: colors.bg, padding: spacing.md, borderTopLeftRadius: 20, borderTopRightRadius: 20, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '700', color: colors.text },
  muted: { color: colors.muted, fontSize: 13 },
  group: { fontWeight: '700', color: colors.text, marginBottom: 4 },
  option: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  optionText: { color: colors.text, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginTop: spacing.md },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: colors.surface, borderRadius: 12, paddingHorizontal: 14, paddingVertical: 8 },
  step: { fontSize: 22, color: colors.primary, fontWeight: '700' },
  qty: { fontSize: 16, fontWeight: '700', minWidth: 20, textAlign: 'center' },
  addBtn: { flex: 1, backgroundColor: colors.primary, borderRadius: 12, padding: 14, alignItems: 'center' },
  addText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
