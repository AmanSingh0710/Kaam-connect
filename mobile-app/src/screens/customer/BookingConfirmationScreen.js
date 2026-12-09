import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function BookingConfirmationScreen({ route, navigation }) {
  const { booking } = route.params;

  return (
    <View style={styles.container}>
      <Ionicons name="checkmark-circle" size={64} color={COLORS.success} />
      <Text style={styles.title}>Request Sent!</Text>
      <Text style={styles.subtitle}>
        Waiting for worker acceptance. You can track live status or call once confirmed.
      </Text>
      <View style={styles.card}>
        <Text style={styles.row}>Category: {booking.category}</Text>
        <Text style={styles.row}>Slot: {booking.bookingDate} at {booking.startTime}</Text>
        <Text style={styles.row}>Worker Charge: ₹{booking.estimatedTotal}</Text>
        <Text style={styles.row}>Status: {booking.bookingStatus}</Text>
      </View>
      <PrimaryButton title="Go to My Bookings" onPress={() => navigation.navigate('CustomerTabs', { screen: 'MyBookings' })} style={{ width: '100%' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text, marginTop: 14 },
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 8, marginBottom: 22 },
  card: { width: '100%', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 20 },
  row: { fontSize: 14, color: COLORS.text, marginBottom: 6, fontWeight: '600' },
});
