import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function CompleteWorkOtpScreen({ route, navigation }) {
  const { bookingId } = route.params;
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);

  async function verifyOtp() {
    if (otp.trim().length !== 4) {
      return Alert.alert('Invalid OTP', 'Enter the 4-digit completion OTP from the customer.');
    }
    setLoading(true);
    try {
      await api.post(`/bookings/${bookingId}/complete-otp`, { otp: otp.trim() });
      Alert.alert('Work Completed', 'Booking marked completed via backend OTP verification.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('OTP Verification Failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Complete Work via OTP</Text>
      <Text style={styles.subtitle}>Ask the customer for the 4-digit work completion OTP.</Text>
      <TextInput style={styles.input} keyboardType="number-pad" maxLength={4} value={otp} onChangeText={setOtp} placeholder="4-digit OTP" />
      <PrimaryButton title="Verify OTP & Complete Booking" onPress={verifyOtp} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 6, marginBottom: 20 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 54, paddingHorizontal: 16, fontSize: 22, letterSpacing: 8, marginBottom: 20 },
});
