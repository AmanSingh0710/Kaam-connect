import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import EmptyState from '../../components/EmptyState';

export default function BookingRequestsScreen({ navigation }) {
  const [requests, setRequests] = useState([]);

  const loadRequests = useCallback(async () => {
    try {
      const res = await api.get('/bookings/my');
      setRequests((res.data.bookings || []).filter((b) => b.bookingStatus === 'pending'));
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { loadRequests(); }, [loadRequests]));

  async function handleAccept(bookingId) {
    try {
      const res = await api.post(`/bookings/${bookingId}/accept`, {}, {
        headers: { 'x-idempotency-key': `comm_${bookingId}` },
      });
      Alert.alert('Booking Confirmed', res.data.message);
      loadRequests();
    } catch (err) {
      if (err.code === 'INSUFFICIENT_WALLET_BALANCE') {
        Alert.alert('Wallet Recharge Needed', err.message, [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Add ₹100 to Wallet', onPress: () => navigation.navigate('EarningsDashboard') },
        ]);
      } else {
        Alert.alert('Error', err.message);
      }
    }
  }

  async function handleReject(bookingId) {
    try {
      await api.post(`/bookings/${bookingId}/reject`, { reason: 'Busy in another shift' });
      Alert.alert('Declined', 'Booking rejected. No commission was charged.');
      loadRequests();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <ScrollView style={styles.container}>
      {requests.length === 0 ? (
        <EmptyState title="No new booking requests" subtitle="Stay online to receive nearby jobs." />
      ) : (
        requests.map((item) => (
          <View key={item._id} style={styles.card}>
            <Text style={styles.title}>{item.category} · ₹{item.estimatedTotal}</Text>
            <Text style={styles.meta}>{item.bookingDate} at {item.startTime} ({item.duration} {item.rateType})</Text>
            <Text style={styles.meta}>{item.workAddress}</Text>
            <Text style={styles.feeNote}>Flat ₹10 commission applies only if you accept.</Text>

            <View style={styles.actions}>
              <TouchableOpacity onPress={() => handleReject(item._id)} style={styles.rejectBtn}>
                <Text style={styles.rejectText}>Reject</Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => handleAccept(item._id)} style={styles.acceptBtn}>
                <Text style={styles.acceptText}>Accept (₹10 Fee)</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  feeNote: { fontSize: 12, color: COLORS.secondary, fontWeight: '700', marginTop: 8 },
  actions: { flexDirection: 'row', gap: 10, marginTop: 14 },
  rejectBtn: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: COLORS.danger, alignItems: 'center', justifyContent: 'center' },
  rejectText: { color: COLORS.danger, fontWeight: '700' },
  acceptBtn: { flex: 1, height: 42, borderRadius: 10, backgroundColor: COLORS.success, alignItems: 'center', justifyContent: 'center' },
  acceptText: { color: '#FFFFFF', fontWeight: '700' },
});
