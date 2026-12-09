import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function VerificationPendingScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Ionicons name="time-outline" size={64} color={COLORS.secondary} />
      <Text style={styles.title}>Verification Pending</Text>
      <Text style={styles.subtitle}>
        Your identity document is under private admin review. Once approved, your profile will appear to nearby customers.
      </Text>
      <PrimaryButton title="Open Labour Dashboard" onPress={() => navigation.replace('LabourTabs')} style={{ width: '100%' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, marginTop: 16 },
  subtitle: { fontSize: 14, color: COLORS.muted, textAlign: 'center', marginTop: 8, marginBottom: 24 },
});
