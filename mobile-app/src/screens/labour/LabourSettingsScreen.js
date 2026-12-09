import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function LabourSettingsScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.meta}>{user?.phone} · Verified Worker Account</Text>
      </View>
      <PrimaryButton title="Edit Profile & Rates" onPress={() => navigation.navigate('LabourProfileSetup')} style={{ marginBottom: 10 }} />
      <PrimaryButton title={`Language: ${language === 'en' ? 'English (Switch to हिन्दी)' : 'हिन्दी (Switch to English)'}`} variant="secondary" onPress={toggleLanguage} style={{ marginBottom: 10 }} />
      <PrimaryButton title="Logout" variant="danger" onPress={logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
});
