import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function CustomerRegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91');
  const [loading, setLoading] = useState(false);

  async function handleSendOtp() {
    if (name.trim().length < 2 || phone.trim().length < 10) {
      return Alert.alert('Missing Details', 'Enter your full name and valid mobile number.');
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/request', { name: name.trim(), phone: phone.trim(), role: 'customer' });
      navigation.navigate('OtpVerify', { phone: phone.trim(), role: 'customer', devOtp: res.data.devOtp });
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Customer Registration</Text>
      <Text style={styles.subtitle}>Book verified local workers with transparent hourly & daily pricing.</Text>

      <Text style={styles.label}>Full Name</Text>
      <TextInput style={styles.input} value={name} onPressIn={undefined} onChangeText={setName} placeholder="e.g. Aman Singh" />

      <Text style={styles.label}>Mobile Number</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+919876543210" />

      <PrimaryButton title="Send Registration OTP" onPress={handleSendOtp} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, paddingTop: 40 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 6, marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 12, height: 48, paddingHorizontal: 14, marginBottom: 16 },
});
