import React from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function BookingDetailsScreen({ route, navigation }) {
  const { booking } = route.params;

  async function handleCancel() {
    try {
      const res = await api.post(`/bookings/${booking._id}/cancel`, { reason: 'Schedule changed' });
      Alert.alert('Updated', res.data.message);
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{booking.category}</Text>
        <Text style={styles.meta}>Status: {booking.bookingStatus}</Text>
        <Text style={styles.meta}>Slot: {booking.bookingDate} at {booking.startTime}</Text>
        <Text style={styles.meta}>Work Address: {booking.workAddress}</Text>
        <Text style={styles.meta}>Job Notes: {booking.jobDescription}</Text>
        <Text style={styles.charge}>Worker Service Charge: ₹{booking.estimatedTotal}</Text>
      </View>

      {booking.canCall && (
        <PrimaryButton
          title="Contact Accepted Worker"
          onPress={() => navigation.navigate('ContactLabourer', { bookingId: booking._id })}
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.bookingStatus === 'in_progress' && (
        <PrimaryButton
          title="View Work Completion OTP"
          variant="secondary"
          onPress={() => navigation.navigate('WorkCompletionStatus', { booking })}
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.bookingStatus === 'completed' && (
        <PrimaryButton
          title="Rate & Review Worker"
          onPress={() => navigation.navigate('RatingsReviews', { bookingId: booking._id })}
          style={{ marginBottom: 10 }}
        />
      )}

      {['pending', 'confirmed'].includes(booking.bookingStatus) && (
        <PrimaryButton title="Cancel Booking" variant="danger" onPress={handleCancel} />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  meta: { fontSize: 14, color: COLORS.muted, marginBottom: 6 },
  charge: { fontSize: 16, fontWeight: '800', color: COLORS.primary, marginTop: 8 },
});
