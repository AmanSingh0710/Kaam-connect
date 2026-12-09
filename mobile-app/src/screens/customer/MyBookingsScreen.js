import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, RefreshControl } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import EmptyState from '../../components/EmptyState';

export default function MyBookingsScreen({ navigation }) {
  const [bookings, setBookings] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadBookings = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await api.get('/bookings/my');
      setBookings(res.data.bookings || []);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(useCallback(() => { loadBookings(); }, [loadBookings]));

  return (
    <ScrollView
      style={styles.container}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={loadBookings} />}
    >
      {bookings.length === 0 ? (
        <EmptyState title="No bookings yet" subtitle="Book a verified worker from the Home tab." />
      ) : (
        bookings.map((b) => (
          <TouchableOpacity
            key={b._id}
            style={styles.card}
            onPress={() => navigation.navigate('BookingDetails', { booking: b })}
          >
            <View style={styles.row}>
              <Text style={styles.title}>{b.category} · {b.labourId?.name || 'Worker'}</Text>
              <Text style={styles.status}>{b.bookingStatus.toUpperCase()}</Text>
            </View>
            <Text style={styles.meta}>{b.bookingDate} · {b.startTime} · ₹{b.estimatedTotal}</Text>
            <Text style={styles.meta} numberOfLines={1}>{b.workAddress}</Text>
          </TouchableOpacity>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  title: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  status: { fontSize: 12, fontWeight: '800', color: COLORS.primary },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 2 },
});
