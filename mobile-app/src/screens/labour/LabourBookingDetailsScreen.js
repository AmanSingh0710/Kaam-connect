import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function LabourBookingDetailsScreen({ route, navigation }) {
  const { booking } = route.params;

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>{booking.category}</Text>
        <Text style={styles.meta}>Status: {booking.bookingStatus}</Text>
        <Text style={styles.meta}>Customer: {booking.customerId?.name}</Text>
        <Text style={styles.meta}>Address: {booking.workAddress}</Text>
        <Text style={styles.meta}>Description: {booking.jobDescription}</Text>
        <Text style={styles.charge}>Worker Earnings: ₹{booking.estimatedTotal}</Text>
      </View>

      {booking.canCall && (
        <PrimaryButton
          title="Call Customer"
          onPress={() => navigation.navigate('CustomerContact', { bookingId: booking._id })}
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.bookingStatus === 'in_progress' && (
        <PrimaryButton
          title="Enter Completion OTP"
          variant="secondary"
          onPress={() => navigation.navigate('CompleteWorkOtp', { bookingId: booking._id })}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  meta: { fontSize: 14, color: COLORS.muted, marginBottom: 4 },
  charge: { fontSize: 16, fontWeight: '800', color: COLORS.success, marginTop: 8 },
});
