
import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert, } from 'react-native';

import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { registerForPushNotificationsAsync } from '../../services/notifications';

export default function OtpVerifyScreen({ route }) {
  const { phone, role, devOtp } = route.params || {};
  const { signInWithSession } = useAuth();

  const [otp, setOtp] = useState(__DEV__ ? (devOtp || '') : '');
  const [loading, setLoading] = useState(false);

  async function handleVerify() {
    if (!phone || !['customer', 'labour'].includes(role)) {
      return Alert.alert('Error', 'Invalid registration session.');
    }

    if (!/^\d{6}$/.test(otp.trim())) {
      return Alert.alert('Invalid OTP', 'Enter a valid 6-digit OTP.');
    }

    setLoading(true);

    try {
      let fcmToken = null;

      // Notifications must not block authentication.
      try {
        fcmToken = await registerForPushNotificationsAsync();
      } catch (notificationError) {
        console.warn(
          'Push notification registration failed:',
          notificationError.message
        );
      }

      const payload = { phone: String(phone).trim(), otp: otp.trim(), };

      if (typeof fcmToken === 'string' && fcmToken.trim()) {
        payload.fcmToken = fcmToken.trim();
      }

      const res = await api.post('/auth/otp/verify', payload);

      const { token, user } = res.data || {};

      if (!token || !user || !user.role) {
        throw new Error('Invalid authentication response from server.');
      }

      if (user.role !== role) {
        throw new Error('Account role does not match registration.');
      }

      await signInWithSession(token, user);

      // RootNavigator handles customer/labour navigation
      // after authentication state changes.

    } catch (err) {
      Alert.alert(
        'Verification Failed',
        err.response?.data?.message ||
        err.message ||
        'Unable to verify OTP.'
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Verify Mobile OTP</Text>

      <Text style={styles.subtitle}>
        Enter the 6-digit OTP sent to {phone}
      </Text>

      {__DEV__ && devOtp ? (
        <Text style={styles.devNote}>
          Development OTP: {devOtp}
        </Text>
      ) : null}

      <TextInput
        style={styles.input}
        keyboardType="number-pad"
        maxLength={6}
        value={otp}
        onChangeText={setOtp}
        placeholder="6-digit OTP"
      />

      <PrimaryButton
        title="Verify & Continue"
        onPress={handleVerify}
        loading={loading}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 20,
    paddingTop: 48,
  },
  title: {
    fontSize: 24,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 8,
    marginBottom: 20,
  },
  devNote: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    padding: 10,
    borderRadius: 10,
    marginBottom: 16,
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    height: 52,
    paddingHorizontal: 16,
    fontSize: 18,
    letterSpacing: 4,
    marginBottom: 20,
  },
});
