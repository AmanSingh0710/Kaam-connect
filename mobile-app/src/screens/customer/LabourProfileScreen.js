import React, { useEffect, useState } from 'react';
import { View, Text, ScrollView, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import PrimaryButton from '../../components/PrimaryButton';

export default function LabourProfileScreen({ route, navigation }) {
  const { labourId, worker } = route.params;
  const [reviews, setReviews] = useState([]);

  useEffect(() => {
    api.get(`/labour/${labourId}`).then((res) => setReviews(res.data.reviews || [])).catch(() => {});
  }, [labourId]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Image source={{ uri: worker.profileImage || 'https://placehold.co/120x120/155EEF/FFFFFF?text=KC' }} style={styles.avatar} />
        <Text style={styles.name}>{worker.workerName || worker.userId?.name}</Text>
        <Text style={styles.meta}>
          {worker.primaryCategory} · {worker.experience} yrs experience · {worker.completedJobsCount || 0} jobs
        </Text>
        {worker.isApproved && (
          <View style={styles.verifiedRow}>
            <Ionicons name="shield-checkmark" size={16} color={COLORS.success} />
            <Text style={styles.verifiedText}>Government ID Verified (18+)</Text>
          </View>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Rates & Availability</Text>
        <Text style={styles.rate}>Hourly: ₹{worker.hourlyRate}/hr · Daily: ₹{worker.dailyRate}/day</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Customer Reviews ({reviews.length})</Text>
        {reviews.length === 0 ? (
          <Text style={styles.meta}>No reviews yet.</Text>
        ) : (
          reviews.map((r) => (
            <View key={r._id} style={styles.reviewRow}>
              <Text style={styles.reviewAuthor}>{r.customerId?.name || 'Customer'} · ★ {r.rating}</Text>
              <Text style={styles.meta}>{r.comment}</Text>
            </View>
          ))
        )}
      </View>

      <PrimaryButton title="Book Worker Now" onPress={() => navigation.navigate('BookingForm', { worker })} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, marginBottom: 12, borderWidth: 1, borderColor: COLORS.border },
  avatar: { width: 72, height: 72, borderRadius: 16, marginBottom: 10 },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8 },
  verifiedText: { fontSize: 13, fontWeight: '700', color: COLORS.success },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  rate: { fontSize: 15, fontWeight: '600', color: COLORS.primary },
  reviewRow: { paddingVertical: 8, borderTopWidth: 1, borderTopColor: COLORS.border },
  reviewAuthor: { fontSize: 13, fontWeight: '700', color: COLORS.text },
});
