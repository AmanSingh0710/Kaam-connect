import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, StyleSheet, ScrollView, Image, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';

export default function AccountProfileScreen({ navigation, role }) {
  const { user, updateUser, logout } = useAuth();
  const { language, toggleLanguage } = useLanguage();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => { setName(user?.name || ''); setEmail(user?.email || ''); }, [user?.name, user?.email]);

  if (user?.role !== role) return <View style={styles.center}><Text>Unable to load profile.</Text></View>;

  async function handleSave() {
    if (name.trim().length < 2 || name.trim().length > 100) return Alert.alert('Invalid Name', 'Enter a valid full name.');
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return Alert.alert('Invalid Email', 'Enter a valid email address.');
    if (newPassword && newPassword.length < 8) return Alert.alert('Invalid Password', 'Password must contain at least 8 characters.');
    setSaving(true);
    try {
      const payload = { name: name.trim(), email: email.trim() };
      if (newPassword) { payload.newPassword = newPassword; if (currentPassword) payload.currentPassword = currentPassword; }
      const response = await api.patch('/auth/me', payload);
      if (!response.data?.success || !response.data?.user) throw new Error('Invalid profile response.');
      updateUser(response.data.user);
      setCurrentPassword(''); setNewPassword('');
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (error) {
      Alert.alert('Update Failed', error.response?.data?.message || error.message || 'Unable to update profile.');
    } finally { setSaving(false); }
  }

  async function handleImageUpload() {
    try {
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) return Alert.alert('Permission Required', 'Please allow photo library access to select your profile picture.');
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.85 });
      if (result.canceled || !result.assets?.length) return;
      const asset = result.assets[0];
      if (asset.fileSize && asset.fileSize > 2 * 1024 * 1024) return Alert.alert('Image Too Large', 'Please select an image smaller than 2 MB.');
      const extension = asset.fileName?.split('.').pop()?.toLowerCase() || 'jpg';
      const mimeType = asset.mimeType || (extension === 'png' ? 'image/png' : extension === 'webp' ? 'image/webp' : 'image/jpeg');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mimeType)) return Alert.alert('Invalid Image', 'Only JPG, PNG and WEBP images are supported.');
      const formData = new FormData();
      formData.append('profileImage', { uri: asset.uri, name: `profile-${Date.now()}.${extension}`, type: mimeType });
      setUploading(true);
      const response = await api.patch('/auth/me/profile-image', formData);
      if (!response.data?.success || !response.data?.user) throw new Error('Invalid image upload response.');
      updateUser(response.data.user);
      Alert.alert('Success', 'Profile picture updated.');
    } catch (error) {
      Alert.alert('Upload Failed', error.response?.data?.message || error.message || 'Unable to upload profile picture.');
    } finally { setUploading(false); }
  }

  function handleLogout() {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Logout', style: 'destructive', onPress: async () => { try { await logout(); } catch (error) { Alert.alert('Logout Error', error.message); } } }
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      'Request Account Deletion',
      'This submits a deletion request for support review. It does not immediately delete active bookings or financial records.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Submit Request',
          style: 'destructive',
          onPress: async () => {
            try {
              const response = await api.post('/account/deletion/request', {
                reason: 'Requested from KaamConnect account settings',
              });
              if (!response.data?.success) throw new Error('Deletion request could not be submitted.');
              Alert.alert(
                'Request Submitted',
                'KaamConnect support will review the account deletion request.'
              );
            } catch (error) {
              Alert.alert(
                'Request Failed',
                error.response?.data?.message || error.message || 'Unable to submit the deletion request.'
              );
            }
          },
        },
      ]
    );
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <View style={styles.header}><Text style={styles.title}>My Profile</Text><Text style={styles.subtitle}>Manage your account information</Text></View>
      <View style={styles.profileCard}>
        <TouchableOpacity style={styles.avatarContainer} onPress={handleImageUpload} disabled={uploading} activeOpacity={0.8}>
          {user?.profileImage ? <Image source={{ uri: user.profileImage }} style={styles.avatar} /> : <View style={styles.avatarFallback}><Ionicons name="person" size={42} color="#777777" /></View>}
          <View style={styles.cameraIcon}>{uploading ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Ionicons name="camera" size={17} color="#FFFFFF" />}</View>
        </TouchableOpacity>
        <Text style={styles.profileName}>{user?.name}</Text>
        <Text style={styles.roleText}>{role === 'customer' ? 'Customer Account' : 'Verified Worker Account'}</Text>
        <View style={styles.verifiedBadge}>
          <Ionicons name={user?.isPhoneVerified ? 'checkmark-circle' : 'alert-circle'} size={15} color={user?.isPhoneVerified ? '#15803D' : '#B45309'} />
          <Text style={styles.verifiedText}>{user?.isPhoneVerified ? 'Mobile Verified' : 'Mobile Not Verified'}</Text>
        </View>
        <TouchableOpacity onPress={handleImageUpload} disabled={uploading}><Text style={styles.changePhoto}>{uploading ? 'Uploading...' : 'Change Profile Picture'}</Text></TouchableOpacity>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Personal Information</Text>
        <Text style={styles.label}>Full Name</Text>
        <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="Enter your full name" maxLength={100} autoCapitalize="words" />
        <Text style={styles.label}>Email Address</Text>
        <TextInput style={styles.input} value={email} onChangeText={setEmail} placeholder="Enter email address" keyboardType="email-address" autoCapitalize="none" maxLength={254} />
        <Text style={styles.label}>Mobile Number</Text>
        <TextInput style={[styles.input, styles.readOnly]} value={user?.phone || ''} editable={false} />
        <Text style={styles.readOnlyNote}>Mobile number cannot be changed from profile settings.</Text>
        <PrimaryButton title="Save Profile" onPress={handleSave} loading={saving} />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Password Settings</Text>
        <Text style={styles.label}>Current Password</Text>
        <TextInput style={styles.input} value={currentPassword} onChangeText={setCurrentPassword} placeholder="Required if a password already exists" secureTextEntry autoCapitalize="none" />
        <Text style={styles.label}>New Password</Text>
        <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} placeholder="Minimum 8 characters" secureTextEntry autoCapitalize="none" />
        <PrimaryButton title="Update Password" variant="secondary" onPress={handleSave} loading={saving} disabled={!newPassword} />
      </View>
      {role === 'labour' && <View style={styles.section}><Text style={styles.sectionTitle}>Worker Details</Text><PrimaryButton title="Edit Profile & Rates" onPress={() => navigation.navigate('LabourProfileSetup')} /></View>}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Settings</Text>
        <PrimaryButton title={`Switch Language (${language === 'en' ? 'हिन्दी' : 'English'})`} variant="secondary" onPress={toggleLanguage} style={{ marginBottom: 12 }} />
        {role === 'customer' && <PrimaryButton title="Help & Support" onPress={() => navigation.navigate('HelpSupport')} style={{ marginBottom: 12 }} />}
        <PrimaryButton title="Request Account Deletion" variant="danger" onPress={handleDeleteAccount} style={{ marginBottom: 12 }} />
        <PrimaryButton title="Logout" variant="danger" onPress={handleLogout} />
      </View>
      <Text style={styles.footer}>KaamConnect • Account Settings</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  content: { padding: 16, paddingBottom: 35 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: { marginBottom: 18 },
  title: { fontSize: 25, fontWeight: '800', color: COLORS.text },
  subtitle: { color: COLORS.muted, marginTop: 5, fontSize: 13 },
  profileCard: { backgroundColor: '#FFFFFF', borderRadius: 18, borderWidth: 1, borderColor: COLORS.border, padding: 22, alignItems: 'center', marginBottom: 16 },
  avatarContainer: { position: 'relative', marginBottom: 12 },
  avatar: { width: 105, height: 105, borderRadius: 53, backgroundColor: '#EEEEEE' },
  avatarFallback: { width: 105, height: 105, borderRadius: 53, backgroundColor: '#EEEEEE', justifyContent: 'center', alignItems: 'center' },
  cameraIcon: { position: 'absolute', bottom: 0, right: 0, width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.primary || '#E5AD00', justifyContent: 'center', alignItems: 'center', borderWidth: 2, borderColor: '#FFFFFF' },
  profileName: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  roleText: { color: COLORS.muted, marginTop: 4, fontSize: 13 },
  verifiedBadge: { flexDirection: 'row', alignItems: 'center', marginTop: 10, gap: 5 },
  verifiedText: { color: '#15803D', fontSize: 12, fontWeight: '600' },
  changePhoto: { color: '#A97800', fontWeight: '700', marginTop: 12 },
  section: { backgroundColor: '#FFFFFF', padding: 17, borderRadius: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 14 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginBottom: 17 },
  label: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  input: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: COLORS.border, borderRadius: 11, height: 48, paddingHorizontal: 13, marginBottom: 15, color: COLORS.text },
  readOnly: { backgroundColor: '#F0F0F0' },
  readOnlyNote: { color: COLORS.muted, fontSize: 11, marginTop: -10, marginBottom: 15 },
  footer: { textAlign: 'center', color: COLORS.muted, fontSize: 11, marginTop: 5 }
});
