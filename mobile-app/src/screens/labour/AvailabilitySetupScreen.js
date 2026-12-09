import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function AvailabilitySetupScreen({ route, navigation }) {
  const prev = route.params || {};
  const [workingDays, setWorkingDays] = useState(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
  const [loading, setLoading] = useState(false);

  function toggleDay(day) {
    setWorkingDays((d) => (d.includes(day) ? d.filter((x) => x !== day) : [...d, day]));
  }

  async function saveProfile() {
    setLoading(true);
    try {
      await api.put('/labour/profile', {
        skills: prev.skills || ['Electrician'],
        primaryCategory: prev.primaryCategory || 'Electrician',
        experience: prev.experience || 3,
        hourlyRate: prev.hourlyRate || 250,
        dailyRate: prev.dailyRate || 950,
        bio: prev.bio || '',
        dateOfBirth: prev.dob || '1994-05-15',
        longitude: prev.longitude || 77.209,
        latitude: prev.latitude || 28.6139,
        address: prev.address || 'Central Delhi',
        city: prev.city || 'New Delhi',
        workingDays,
      });
      navigation.replace('VerificationPending');
    } catch (err) {
      Alert.alert('Save Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Working Availability</Text>
      <Text style={styles.subtitle}>Step 5 of 5 · Choose your active work days</Text>
      <View style={styles.row}>
        {DAYS.map((day) => {
          const active = workingDays.includes(day);
          return (
            <TouchableOpacity key={day} onPress={() => toggleDay(day)} style={[styles.day, active && styles.dayActive]}>
              <Text style={[styles.dayText, active && { color: '#FFFFFF' }]}>{day}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <PrimaryButton title="Save & Submit Profile" onPress={saveProfile} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 20 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  day: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
  dayActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  dayText: { fontWeight: '700', color: COLORS.text },
});
