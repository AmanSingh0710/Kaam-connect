import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export default function CustomerProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();

  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.name}>{user?.name}</Text>
        <Text style={styles.meta}>{user?.phone} · Customer</Text>
      </View>
      <PrimaryButton
        title={`Switch Language (${language === 'en' ? 'हिन्दी' : 'English'})`}
        variant="secondary"
        onPress={toggleLanguage}
        style={{ marginBottom: 12 }}
      />
      <PrimaryButton
        title="Help & Support"
        onPress={() => navigation.navigate('HelpSupport')}
        style={{ marginBottom: 12 }}
      />
      <PrimaryButton title="Logout" variant="danger" onPress={logout} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', padding: 18, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 16 },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 14, color: COLORS.muted, marginTop: 4 },
});
