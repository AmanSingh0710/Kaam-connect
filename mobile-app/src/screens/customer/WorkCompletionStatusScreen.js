import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { COLORS } from '../../utils/constants';

export default function WorkCompletionStatusScreen({ route }) {
  const { booking, completionOtp } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Work in Progress</Text>
      <Text style={styles.subtitle}>
        Share the 4-digit completion OTP with the worker ONLY after inspecting completed work.
      </Text>
      <View style={styles.otpBox}>
        <Text style={styles.otpLabel}>Completion OTP (SMS & Push Sent)</Text>
        <Text style={styles.otpCode}>{completionOtp || 'Check SMS'}</Text>
      </View>
      <Text style={styles.meta}>Booking ID: {booking._id}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 24, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 8, marginBottom: 24 },
  otpBox: { backgroundColor: '#FFFFFF', padding: 24, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center', width: '100%' },
  otpLabel: { fontSize: 12, color: COLORS.muted, fontWeight: '600' },
  otpCode: { fontSize: 32, fontWeight: '800', color: COLORS.primary, marginTop: 8, letterSpacing: 6 },
  meta: { marginTop: 16, fontSize: 12, color: COLORS.muted },
});
