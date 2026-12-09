import React, { useState } from 'react';
import { View, Text, TextInput, ScrollView, StyleSheet, Alert } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function LabourProfileSetupScreen({ navigation }) {
  const [dob, setDob] = useState('1994-05-15');
  const [experience, setExperience] = useState('5');
  const [bio, setBio] = useState('');

  function handleNext() {
    const birthYear = Number(dob.split('-')[0]);
    if (!birthYear || new Date().getFullYear() - birthYear < 18) {
      return Alert.alert('Age Requirement', 'Workers must be 18 years or older.');
    }
    navigation.navigate('IdentityUpload', { dob, experience: Number(experience) || 1, bio });
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Worker Profile Setup</Text>
      <Text style={styles.subtitle}>Step 1 of 5 · Basic details & 18+ eligibility</Text>

      <Text style={styles.label}>Date of Birth (YYYY-MM-DD)</Text>
      <TextInput style={styles.input} value={dob} onChangeText={setDob} placeholder="1994-05-15" />

      <Text style={styles.label}>Years of Experience</Text>
      <TextInput style={styles.input} value={experience} onChangeText={setExperience} keyboardType="number-pad" />

      <Text style={styles.label}>Work Bio</Text>
      <TextInput
        style={[styles.input, { height: 90, paddingTop: 12, textAlignVertical: 'top' }]}
        multiline
        value={bio}
        onChangeText={setBio}
        placeholder="Describe your tools, specialties, and past work..."
      />

      <PrimaryButton title="Continue to ID Verification" onPress={handleNext} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginBottom: 20, marginTop: 4 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 46, paddingHorizontal: 14, marginBottom: 16 },
});
