import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function IdentityUploadScreen({ route, navigation }) {
  const { dob, experience, bio } = route.params;
  const [documentType, setDocumentType] = useState('masked_aadhaar');
  const [last4, setLast4] = useState('');
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function pickDocument() {
    const res = await DocumentPicker.getDocumentAsync({ type: ['image/*', 'application/pdf'] });
    if (!res.canceled && res.assets?.[0]) {
      setFile(res.assets[0]);
    }
  }

  async function handleSubmit() {
    if (!/^\d{4}$/.test(last4) || !file || !consent) {
      return Alert.alert('Required', 'Upload a masked ID, enter last 4 digits only, and accept consent.');
    }
    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('documentType', documentType);
      formData.append('maskedIdLast4', last4);
      formData.append('declaredAge18Plus', 'true');
      formData.append('consentAccepted', 'true');
      formData.append('document', {
        uri: file.uri,
        name: file.name || 'identity.jpg',
        type: file.mimeType || 'image/jpeg',
      });
      await api.post('/labour/identity', formData, { headers: { 'Content-Type': 'multipart/form-data' } });
      navigation.navigate('SkillSelection', { dob, experience, bio });
    } catch (err) {
      Alert.alert('Upload Failed', err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Identity Verification</Text>
      <Text style={styles.subtitle}>Step 2 of 5 · Private admin-only KYC. Upload Masked Aadhaar / VID only.</Text>

      <Text style={styles.label}>Last 4 Digits Only (Do NOT enter full 12-digit Aadhaar)</Text>
      <TextInput style={styles.input} maxLength={4} keyboardType="number-pad" value={last4} onChangeText={setLast4} placeholder="e.g. 4829" />

      <TouchableOpacity onPress={pickDocument} style={styles.uploadBtn}>
        <Text style={styles.uploadText}>{file ? `Selected: ${file.name}` : 'Select Masked ID Image / PDF'}</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setConsent(!consent)} style={styles.consentRow}>
        <Text style={styles.consentText}>{consent ? '☑' : '☐'} I confirm I am 18+ and consent to private KYC verification.</Text>
      </TouchableOpacity>

      <PrimaryButton title="Upload & Continue" onPress={handleSubmit} loading={loading} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.muted, marginTop: 4, marginBottom: 20 },
  label: { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 48, paddingHorizontal: 14, marginBottom: 16 },
  uploadBtn: { borderWidth: 1, borderStyle: 'dashed', borderColor: COLORS.primary, borderRadius: 12, padding: 18, alignItems: 'center', marginBottom: 16, backgroundColor: '#EFF6FF' },
  uploadText: { color: COLORS.primary, fontWeight: '700' },
  consentRow: { marginBottom: 20 },
  consentText: { fontSize: 13, color: COLORS.text, lineHeight: 19 },
});
