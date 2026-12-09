import React, { useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS, LABOUR_CATEGORIES } from '../../utils/constants';

export default function SkillSelectionScreen({ route, navigation }) {
  const prev = route.params || {};
  const [selected, setSelected] = useState(['Electrician']);

  function toggleSkill(skill) {
    setSelected((list) => (list.includes(skill) ? list.filter((s) => s !== skill) : [...list, skill]));
  }

  function handleNext() {
    if (selected.length === 0) return Alert.alert('Select Skill', 'Choose at least one labour skill.');
    navigation.navigate('RatesSetup', { ...prev, skills: selected, primaryCategory: selected[0] });
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Select Your Skills</Text>
      <Text style={styles.subtitle}>Step 3 of 5 · Pick one or more categories</Text>
      <View style={styles.grid}>
        {LABOUR_CATEGORIES.map((cat) => {
          const active = selected.includes(cat.id);
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => toggleSkill(cat.id)}
              style={[styles.chip, active && styles.chipActive]}
            >
              <Text style={[styles.chipText, active && { color: '#FFFFFF' }]}>{cat.en}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
      <PrimaryButton title="Continue to Rates" onPress={handleNext} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 24 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
});
