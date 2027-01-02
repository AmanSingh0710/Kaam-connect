import React, { useCallback, useRef, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import RazorpayCheckout from 'react-native-razorpay';
import api from '../../services/api';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function EarningsDashboardScreen({ navigation }) {
  const [wallet, setWallet] = useState({ balance: 0, totalCredited: 0, totalCommissionDebited: 0 });
  const [loading, setLoading] = useState(false);
  const idempotencyKeyRef = useRef(null);

  const loadWallet = useCallback(async () => {
    const res = await api.get('/wallet').catch(() => null);
    if (res?.data?.wallet) setWallet(res.data.wallet);
  }, []);

  useFocusEffect(useCallback(() => { loadWallet(); }, [loadWallet]));

  async function addFunds(amount) {
    setLoading(true);
    let checkoutStarted = false;
    let checkoutSucceeded = false;
    try {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = `wallet-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
      }

      const orderResponse = await api.post(
        '/wallet/topup',
        { amount, paymentMethod: 'upi' },
        { headers: { 'X-Idempotency-Key': idempotencyKeyRef.current } }
      );
      const order = orderResponse.data;
      if (!order?.success || !order.orderId || !order.keyId) {
        throw new Error('Unable to start wallet payment.');
      }

      if (order.topupStatus !== 'captured') {
        checkoutStarted = true;
        const payment = await RazorpayCheckout.open({
          key: order.keyId,
          order_id: order.orderId,
          amount: String(order.amount),
          currency: order.currency,
          name: 'KaamConnect',
          description: 'Wallet top-up',
          prefill: {},
          theme: { color: COLORS.primary },
        });
        checkoutSucceeded = true;

        const verification = await api.post('/wallet/topup/verify', {
          razorpay_order_id: payment.razorpay_order_id,
          razorpay_payment_id: payment.razorpay_payment_id,
          razorpay_signature: payment.razorpay_signature,
        });
        if (!verification.data?.success || verification.data.topupStatus !== 'captured') {
          throw new Error('Payment is being verified. Check your wallet balance shortly.');
        }
      }

      idempotencyKeyRef.current = null;
      await loadWallet();
      Alert.alert('Wallet Recharged', `₹${amount} added successfully.`);
    } catch (err) {
      if (
        (checkoutStarted && !checkoutSucceeded) ||
        ['PAYMENT_FAILED', 'TOPUP_ORDER_NOT_REUSABLE'].includes(err.response?.data?.code)
      ) {
        idempotencyKeyRef.current = null;
      }
      Alert.alert('Top-up Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.label}>Current Platform Wallet Balance</Text>
        <Text style={styles.balance}>₹{wallet.balance}</Text>
        <Text style={styles.meta}>Total Commission Deducted: ₹{wallet.totalCommissionDebited || 0}</Text>
      </View>

      <PrimaryButton title="Add ₹100 via UPI" onPress={() => addFunds(100)} loading={loading} style={{ marginBottom: 10 }} />
      <PrimaryButton title="View ₹10 Commission History" variant="secondary" onPress={() => navigation.navigate('CommissionHistory')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 20, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  label: { fontSize: 13, color: COLORS.muted, fontWeight: '600' },
  balance: { fontSize: 32, fontWeight: '800', color: COLORS.primary, marginVertical: 6 },
  meta: { fontSize: 13, color: COLORS.text },
});
