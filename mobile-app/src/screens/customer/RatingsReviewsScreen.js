import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function RatingsReviewsScreen({ route, navigation }) {
  const { bookingId } = route.params;
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit() {
    setLoading(true);
    try {
      await api.post('/reviews', { bookingId, rating, comment });
      Alert.alert('Thank You', 'Your review has been submitted.');
      navigation.goBack();
    } catch (err) {
      Alert.alert('Error', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Rate Your Experience</Text>
      <View style={styles.stars}>
        {[1, 2, 3, 4, 5].map((s) => (
          <TouchableOpacity key={s} onPress={() => setRating(s)} style={styles.starBtn}>
            <Text style={{ fontSize: 28, color: s <= rating ? COLORS.secondary : '#CBD5E1' }}>★</Text>
          </TouchableOpacity>
        ))}
      </View>
      <TextInput
        style={styles.input}
        multiline
        placeholder="Share feedback on punctuality and work quality..."
        value={comment}
        onChangeText={setComment}
      />
      <PrimaryButton title="Submit Review" onPress={handleSubmit} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginBottom: 16 },
  stars: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  starBtn: { padding: 4 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 110, padding: 14, textAlignVertical: 'top', marginBottom: 20 },
});
