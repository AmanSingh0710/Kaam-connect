import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';

export default function RoleSelectScreen({ navigation }) {
  const { language, toggleLanguage, t } = useLanguage();

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <Text style={styles.brand}>KaamConnect</Text>
        <TouchableOpacity onPress={toggleLanguage} style={styles.langBtn}>
          <Text style={styles.langText}>{language === 'en' ? 'हिन्दी' : 'English'}</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.title}>{t('selectRole')}</Text>
      <Text style={styles.subtitle}>{t('tagline')}</Text>

      <TouchableOpacity
        style={styles.roleCard}
        onPress={() => navigation.navigate('CustomerRegister')}
      >
        <View style={[styles.iconBox, { backgroundColor: '#EFF6FF' }]}>
          <Ionicons name="search" size={26} color={COLORS.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.roleTitle}>{t('customerRole')}</Text>
          <Text style={styles.roleDesc}>Find verified electricians, plumbers, carpenters & daily helpers nearby</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
      </TouchableOpacity>

      <TouchableOpacity
        style={styles.roleCard}
        onPress={() => navigation.navigate('LabourRegister')}
      >
        <View style={[styles.iconBox, { backgroundColor: '#FFFBEB' }]}>
          <Ionicons name="construct" size={26} color={COLORS.secondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.roleTitle}>{t('labourRole')}</Text>
          <Text style={styles.roleDesc}>Receive direct local jobs with a flat ₹10 fee only when you accept</Text>
        </View>
        <Ionicons name="chevron-forward" size={20} color={COLORS.muted} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 20, paddingTop: 56 },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 },
  brand: { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  langBtn: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border },
  langText: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  title: { fontSize: 26, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 15, color: COLORS.muted, marginTop: 6, marginBottom: 28 },
  roleCard: { flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18, marginBottom: 16, borderWidth: 1, borderColor: COLORS.border },
  iconBox: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  roleTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  roleDesc: { fontSize: 13, color: COLORS.muted, marginTop: 4, lineHeight: 18 },
});
