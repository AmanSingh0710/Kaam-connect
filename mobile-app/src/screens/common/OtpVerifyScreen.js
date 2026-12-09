import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { registerForPushNotificationsAsync } from '../../services/notifications';

export default function OtpVerifyScreen({ route, navigation }) {
  const { phone, role, devOtp } = route.params;
  const { signInWithSession } = useAuth();
  const [otp, setOtp] = useState(devOtp || '');
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    if (otp.trim().length !== 6) {
      return Alert.alert('Invalid OTP', 'Enter the 6-digit login OTP.');
    }
    setLoading(true);
    try {
      const fcmToken = await registerForPushNotificationsAsync();
      const res = await api.post('/auth/otp/verify', { phone, otp: otp.trim(), fcmToken });
      await signInWithSession(res.data.token, res.data.user);
      if (role === 'labour') {
        navigation.reset({ index: 0, routes: [{ name: 'LabourProfileSetup' }] });
      }
    } catch (err) {
      Alert.alert('Verification Failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Mobile OTP</Text>
      <Text style={styles.subtitle}>Enter the 6-digit login OTP sent to {phone}</Text>
      {devOtp ? <Text style={styles.devNote}>Development OTP: {devOtp}</Text> : null}

      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
        placeholder="6-digit OTP"
      />

      <PrimaryButton title="Verify & Continue" onPress={handleVerify} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, paddingTop: 48 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 8, marginBottom: 20 },
  devNote: { backgroundColor: '#FEF3C7', color: '#92400E', padding: 10, borderRadius: 10, marginBottom: 16, fontWeight: '600' },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, height: 52, paddingHorizontal: 16, fontSize: 18, letterSpacing: 4, marginBottom: 20 },
});
