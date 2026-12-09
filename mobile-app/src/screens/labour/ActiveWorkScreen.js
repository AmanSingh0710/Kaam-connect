import React, { useCallback, useState } from 'react';
import { View, Text, ScrollView, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import PrimaryButton from '../../components/PrimaryButton';
import EmptyState from '../../components/EmptyState';
import { COLORS } from '../../utils/constants';

export default function ActiveWorkScreen({ navigation }) {
  const [jobs, setJobs] = useState([]);

  const loadJobs = useCallback(async () => {
    const res = await api.get('/bookings/my').catch(() => ({ data: { bookings: [] } }));
    setJobs((res.data.bookings || []).filter((b) => ['confirmed', 'in_progress'].includes(b.bookingStatus)));
  }, []);

  useFocusEffect(useCallback(() => { loadJobs(); }, [loadJobs]));

  async function handleStartWork(bookingId) {
    try {
      await api.post(`/bookings/${bookingId}/start`);
      Alert.alert('Work Started', 'A 4-digit completion OTP has been sent to the customer.');
      loadJobs();
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  return (
    <ScrollView style={styles.container}>
      {jobs.length === 0 ? (
        <EmptyState title="No active jobs" subtitle="Accepted bookings appear here." />
      ) : (
        jobs.map((job) => (
          <View key={job._id} style={styles.card}>
            <Text style={styles.title}>{job.category} · {job.customerId?.name}</Text>
            <Text style={styles.meta}>{job.workAddress}</Text>
            <Text style={styles.meta}>Status: {job.bookingStatus}</Text>
            <View style={{ marginTop: 12, gap: 8 }}>
              <PrimaryButton title="Call Customer" onPress={() => navigation.navigate('CustomerContact', { bookingId: job._id })} />
              {job.bookingStatus === 'confirmed' ? (
                <PrimaryButton title="Start Work & Send Completion OTP" variant="secondary" onPress={() => handleStartWork(job._id)} />
              ) : (
                <PrimaryButton title="Enter Completion OTP" variant="secondary" onPress={() => navigation.navigate('CompleteWorkOtp', { bookingId: job._id })} />
              )}
            </View>
          </View>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  title: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
});
