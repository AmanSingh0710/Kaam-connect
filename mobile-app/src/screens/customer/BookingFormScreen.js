import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function BookingFormScreen({ route, navigation }) {
  const { worker } = route.params;
  const [rateType, setRateType] = useState('hourly');
  const [bookingDate, setBookingDate] = useState(() => {
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${today.getFullYear()}-${month}-${day}`;
  });
  const [startTime, setStartTime] = useState('10:00 AM');
  const [duration, setDuration] = useState('3');
  const [workAddress, setWorkAddress] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [loading, setLoading] = useState(false);

  const unitRate = rateType === 'daily' ? worker.dailyRate : worker.hourlyRate;
  const estimatedTotal = unitRate * (Number(duration) || 1);

  async function handleSubmit() {
    if (workAddress.trim().length < 5 || jobDescription.trim().length < 5) {
      return Alert.alert('Incomplete Form', 'Please enter full work address and job description.');
    }
    setLoading(true);
    let location = {};
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status === 'granted') {
        try {
          const position = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
          };
        } catch (locationError) {
          console.warn('Unable to get device location; using the entered work address.', locationError.message);
        }
      }
    } catch (permissionError) {
      console.warn('Location permission unavailable; using the entered work address.', permissionError.message);
    }

    try {
      const res = await api.post('/bookings', {
        labourId: worker.userId?._id || worker.userId,
        category: worker.primaryCategory,
        bookingDate,
        startTime,
        duration: Number(duration) || 1,
        rateType,
        workAddress: workAddress.trim(),
        jobDescription: jobDescription.trim(),
        ...location,
      });
      navigation.replace('BookingConfirmation', { booking: res.data.booking, worker });
    } catch (err) {
      Alert.alert('Booking Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <Text style={styles.title}>Book {worker.workerName || worker.userId?.name}</Text>
      <Text style={styles.subtitle}>{worker.primaryCategory}</Text>

      <Text style={styles.label}>Rate Type</Text>
      <View style={styles.row}>
        {['hourly', 'daily'].map((mode) => (
          <TouchableOpacity
            key={mode}
            onPress={() => setRateType(mode)}
            style={[styles.modeBtn, rateType === mode && styles.modeActive]}
          >
            <Text style={[styles.modeText, rateType === mode && { color: '#FFFFFF' }]}>
              {mode === 'hourly' ? `Hourly (₹${worker.hourlyRate})` : `Daily (₹${worker.dailyRate})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Date</Text>
      <TextInput style={styles.input} value={bookingDate} onChangeText={setBookingDate} />

      <Text style={styles.label}>Start Time</Text>
      <TextInput style={styles.input} value={startTime} onChangeText={setStartTime} />

      <Text style={styles.label}>Expected Duration ({rateType === 'daily' ? 'Days' : 'Hours'})</Text>
      <TextInput style={styles.input} keyboardType="number-pad" value={duration} onChangeText={setDuration} />

      <Text style={styles.label}>Work Address</Text>
      <TextInput style={styles.input} value={workAddress} onChangeText={setWorkAddress} placeholder="Flat / House No, Street, Landmark" />

      <Text style={styles.label}>Job Description</Text>
      <TextInput
        style={[styles.input, { height: 90, textAlignVertical: 'top', paddingTop: 12 }]}
        multiline
        value={jobDescription}
        onChangeText={setJobDescription}
        placeholder="Describe the repair or installation task..."
      />

      <View style={styles.summary}>
        <Text style={styles.summaryText}>Estimated Worker Charge: ₹{estimatedTotal}</Text>
        <Text style={styles.summarySub}>Platform fee (₹10) is billed only when the worker accepts.</Text>
        <Text style={styles.summarySub}>Location is optional; your entered work address is used if you decline.</Text>
      </View>

      <PrimaryButton title="Send Booking Request" onPress={handleSubmit} loading={loading} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 14, color: COLORS.muted, marginBottom: 16 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6, marginTop: 10 },
  row: { flexDirection: 'row', gap: 10 },
  modeBtn: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  modeActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  modeText: { fontWeight: '600', fontSize: 13, color: COLORS.text },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 46, paddingHorizontal: 14 },
  summary: { backgroundColor: '#EFF6FF', padding: 14, borderRadius: 12, marginVertical: 16 },
  summaryText: { fontSize: 15, fontWeight: '800', color: COLORS.primary },
  summarySub: { fontSize: 12, color: COLORS.muted, marginTop: 4 },
});
