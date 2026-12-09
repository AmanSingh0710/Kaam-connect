import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function EarningsDashboardScreen({ navigation }) {
  const [wallet, setWallet] = useState({ balance: 0, totalCredited: 0, totalCommissionDebited: 0 });
  const [loading, setLoading] = useState(false);

  const loadWallet = useCallback(async () => {
    const res = await api.get('/wallet').catch(() => null);
    if (res?.data?.wallet) setWallet(res.data.wallet);
  }, []);

  useFocusEffect(useCallback(() => { loadWallet(); }, [loadWallet]));

  async function addFunds(amount) {
    setLoading(true);
    try {
      const res = await api.post('/wallet/topup', { amount, paymentMethod: 'upi' });
      setWallet(res.data.wallet);
      Alert.alert('Wallet Recharged', `₹${amount} added successfully.`);
    } catch (err) {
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
