import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function RatesSetupScreen({ route, navigation }) {
  const prev = route.params || {};
  const [hourlyRate, setHourlyRate] = useState('250');
  const [dailyRate, setDailyRate] = useState('950');

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Set Hourly & Daily Rates</Text>
      <Text style={styles.subtitle}>Step 4 of 5 · Customers see these transparent rates upfront.</Text>

      <Text style={styles.label}>Hourly Rate (₹)</Text>
      <TextInput style={styles.input} keyboardType="number-pad" value={hourlyRate} onChangeText={setHourlyRate} />

      <Text style={styles.label}>Daily Rate (₹)</Text>
      <TextInput style={styles.input} keyboardType="number-pad" value={dailyRate} onChangeText={setDailyRate} />

      <PrimaryButton
        title="Continue to Location"
        onPress={() =>
          navigation.navigate('LocationSetup', {
            ...prev,
            hourlyRate: Number(hourlyRate) || 250,
            dailyRate: Number(dailyRate) || 950,
          })
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 48, paddingHorizontal: 14, marginBottom: 16 },
});
