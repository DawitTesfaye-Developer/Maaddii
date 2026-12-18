import { View, Text, SectionList, Image, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useCart } from '../contexts/CartContext';
import type { MenuCategory, Merchant } from '../lib/types';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AppStackParamList } from '../navigation/RootNavigator';

type Props = NativeStackScreenProps<AppStackParamList, 'Merchant'>;

export default function MerchantScreen({ route, navigation }: Props) {
    const { merchantId } = route.params;
    const { add, itemCount, subtotal } = useCart();

    const { data, isLoading } = useQuery({
        queryKey: ['merchant-menu', merchantId],
        queryFn: () =>
            api.get<{ data: { merchant: Merchant; menu: MenuCategory[] } }>(`/merchants/${merchantId}/menu`)
                .then((r) => r.data.data),
    });

    if (isLoading || !data) return <ActivityIndicator style={{ marginTop: 60 }} />;

    const sections = data.menu.map((c) => ({ title: c.name, data: c.items }));

    return (
        <View style={{ flex: 1 }}>
            <SectionList
                sections={sections}
                keyExtractor={(item) => String(item.id)}
                ListHeaderComponent={
                    <View>
                        <Image
                            source={{ uri: data.merchant.cover_image_url ?? 'https://via.placeholder.com/400x200' }}
                            style={styles.cover}
                        />
                        <View style={{ padding: 16 }}>
                            <Text style={styles.title}>{data.merchant.name}</Text>
                            <Text style={styles.meta}>
                                {data.merchant.is_open ? '● Open' : '● Closed'} · ~{data.merchant.avg_prep_minutes} min
                                {(data.merchant.rating_count ?? 0) > 0 ? ` · ⭐ ${data.merchant.rating_avg} (${data.merchant.rating_count})` : ''}
                            </Text>
                        </View>
                    </View>
                }
                renderSectionHeader={({ section }) => (
                    <Text style={styles.sectionHeader}>{section.title}</Text>
                )}
                renderItem={({ item }) => (
                    <Pressable
                        style={styles.row}
                        disabled={!item.is_available}
                        onPress={() => add(data.merchant, item)}
                    >
                        <View style={{ flex: 1 }}>
                            <Text style={styles.itemName}>{item.name}</Text>
                            {item.description && <Text style={styles.itemDesc}>{item.description}</Text>}
                            <Text style={styles.price}>{item.price.toFixed(0)} ETB</Text>
                        </View>
                        {!item.is_available && <Text style={styles.outOfStock}>Unavailable</Text>}
                    </Pressable>
                )}
                contentContainerStyle={{ paddingBottom: 120 }}
            />

            {itemCount > 0 && (
                <Pressable
                    style={styles.cartBar}
                    onPress={() => navigation.navigate('Cart')}
                >
                    <Text style={styles.cartText}>{itemCount} items · {subtotal.toFixed(0)} ETB</Text>
                    <Text style={styles.cartCta}>View cart →</Text>
                </Pressable>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    cover: { width: '100%', height: 200 },
    title: { fontSize: 22, fontWeight: '800', color: '#111' },
    meta: { color: '#666', marginTop: 4 },
    sectionHeader: { backgroundColor: '#f3f4f6', padding: 12, fontWeight: '700', fontSize: 15, color: '#374151' },
    row: { flexDirection: 'row', padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: '#e5e7eb' },
    itemName: { fontSize: 15, fontWeight: '600' },
    itemDesc: { color: '#6b7280', marginTop: 2, fontSize: 13 },
    price: { marginTop: 6, color: '#c8392b', fontWeight: '600' },
    outOfStock: { color: '#9ca3af', fontSize: 12, alignSelf: 'center' },
    cartBar: { position: 'absolute', left: 16, right: 16, bottom: 24, backgroundColor: '#c8392b', padding: 16, borderRadius: 14, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    cartText: { color: '#fff', fontWeight: '600' },
    cartCta: { color: '#fff', fontWeight: '700' },
});