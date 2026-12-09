import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function HelpSupportScreen({ navigation }) {
  const [bookingId, setBookingId] = useState('');
  const [reason, setReason] = useState('');

  async function submitDispute() {
    if (!bookingId.trim() || reason.trim().length < 5) {
      return Alert.alert('Required', 'Enter booking ID and complaint details.');
    }
    try {
      await api.post('/reviews/complaints', { bookingId: bookingId.trim(), reason: reason.trim() });
      Alert.alert('Submitted', 'Our support team will review your complaint.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Help & Dispute Support</Text>
      <TextInput style={styles.input} placeholder="Booking ID" value={bookingId} onChangeText={setBookingId} />
      <TextInput style={[styles.input, { height: 100 }]} multiline placeholder="Describe issue..." value={reason} onChangeText={setReason} />
      <PrimaryButton title="Submit Complaint" onPress={submitDispute} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 16 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, padding: 14, marginBottom: 14 },
});
