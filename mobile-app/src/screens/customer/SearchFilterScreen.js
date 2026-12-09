import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS, LABOUR_CATEGORIES } from '../../utils/constants';

export default function SearchFilterScreen({ navigation }) {
  const [category, setCategory] = useState('All');
  const [rateType, setRateType] = useState('hourly');
  const [maxRate, setMaxRate] = useState('500');

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Rate Mode</Text>
      <View style={styles.row}>
        {['hourly', 'daily'].map((mode) => (
          <TouchableOpacity
            key={mode}
            onPress={() => setRateType(mode)}
            style={[styles.toggleBtn, rateType === mode && styles.toggleActive]}
          >
            <Text style={[styles.toggleText, rateType === mode && { color: '#FFFFFF' }]}>
              {mode === 'hourly' ? 'Hourly Rate' : 'Daily Rate'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Max Budget (₹)</Text>
      <TextInput style={styles.input} keyboardType="number-pad" value={maxRate} onChangeText={setMaxRate} />

      <Text style={styles.label}>Category</Text>
      <View style={styles.catGrid}>
        {['All', ...LABOUR_CATEGORIES.map((c) => c.id)].map((cat) => (
          <TouchableOpacity
            key={cat}
            onPress={() => setCategory(cat)}
            style={[styles.catChip, category === cat && styles.toggleActive]}
          >
            <Text style={[styles.catText, category === cat && { color: '#FFFFFF' }]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <PrimaryButton
        title="Apply Filters"
        onPress={() => navigation.navigate('NearbyLabourers', { category, rateType, maxRate })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  label: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 8, marginTop: 12 },
  row: { flexDirection: 'row', gap: 10 },
  toggleBtn: { flex: 1, height: 42, borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  toggleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  toggleText: { fontWeight: '600', color: COLORS.text },
  input: { backgroundColor: '#FFFFFF', borderRadius: 10, borderWidth: 1, borderColor: COLORS.border, height: 46, paddingHorizontal: 14 },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 24 },
  catChip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
  catText: { fontSize: 12, fontWeight: '600', color: COLORS.text },
});
