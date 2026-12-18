import { useQueryClient } from '@tanstack/react-query';
import { useStripe } from '@stripe/stripe-react-native';
import { Alert } from 'react-native';
import { api } from '../lib/api';

/**
 * Opens the Stripe PaymentSheet for an order. The server marks the order paid only after
 * Stripe's webhook arrives, so the UI just refreshes and the realtime events do the rest.
 * Returns true if the user completed the payment sheet.
 */
export function usePaySheet() {
  const { initPaymentSheet, presentPaymentSheet } = useStripe();
  const qc = useQueryClient();

  const payOrder = async (orderId: number): Promise<boolean> => {
    try {
      const { client_secret } = await api<{ client_secret: string }>(`/customer/orders/${orderId}/pay`, { method: 'POST' });

      const init = await initPaymentSheet({
        paymentIntentClientSecret: client_secret,
        merchantDisplayName: 'Food Delivery',
        allowsDelayedPaymentMethods: false,
      });
      if (init.error) throw new Error(init.error.message);

      const result = await presentPaymentSheet();
      if (result.error) {
        if (result.error.code !== 'Canceled') Alert.alert('Payment failed', result.error.message);
        return false;
      }
      return true;
    } catch (e: any) {
      Alert.alert('Payment error', e.message ?? 'Please try again');
      return false;
    } finally {
      qc.invalidateQueries({ queryKey: ['order', orderId] });
      qc.invalidateQueries({ queryKey: ['orders'] });
    }
  };

  return { payOrder };
}
