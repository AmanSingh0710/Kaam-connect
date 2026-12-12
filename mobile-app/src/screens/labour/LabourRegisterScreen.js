import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function LabourRegisterScreen({ navigation }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91');
  const [loading, setLoading] = useState(false);

  async function handleRequestOtp() {
    if (name.trim().length < 2 || phone.trim().length < 10) {
      return Alert.alert('Invalid Details', 'Enter your legal full name and mobile number.');
    }
    setLoading(true);
    try {
      const res = await api.post('/auth/otp/request', { name: name.trim(), phone: phone.trim(), role: 'labour' });
      navigation.navigate('OtpVerify', { phone: phone.trim(), role: 'labour', devOtp: res.data.devOtp });
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Worker Registration (18+)</Text>
      <Text style={styles.subtitle}>Join KaamConnect to get local hourly & daily bookings. Flat ₹10 fee only on accepted jobs.</Text>

      <Text style={styles.label}>Full Legal Name</Text>
      <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="e.g. Rajesh Sharma" />

      <Text style={styles.label}>Mobile Number</Text>
      <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="+919876543210" />

      <PrimaryButton title="Send Registration OTP" onPress={handleRequestOtp} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, paddingTop: 40 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginTop: 6, marginBottom: 24 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 48, paddingHorizontal: 14, marginBottom: 16 },
});
