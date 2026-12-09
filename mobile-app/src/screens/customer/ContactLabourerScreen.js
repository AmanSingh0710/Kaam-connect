import React, { useEffect, useState } from 'react';
import { View, Text, Linking, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function ContactLabourerScreen({ route }) {
  const { bookingId } = route.params;
  const [contact, setContact] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get(`/bookings/${bookingId}/contact`)
      .then((res) => setContact(res.data.contact))
      .catch((err) => setError(err.message));
  }, [bookingId]);

  return (
    <View style={styles.container}>
      {error ? (
        <Text style={styles.error}>{error}</Text>
      ) : contact ? (
        <View style={styles.card}>
          <Text style={styles.name}>{contact.name}</Text>
          <Text style={styles.phone}>{contact.phone}</Text>
          <PrimaryButton title="Call Worker Now" onPress={() => Linking.openURL(`tel:${contact.phone}`)} />
        </View>
      ) : (
        <Text>Loading permitted contact...</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, justifyContent: 'center' },
  card: { backgroundColor: '#FFFFFF', padding: 20, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  phone: { fontSize: 18, fontWeight: '700', color: COLORS.primary, marginVertical: 14 },
  error: { color: COLORS.danger, textAlign: 'center', fontSize: 15 },
});
