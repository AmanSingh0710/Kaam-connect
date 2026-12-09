import React, { useState } from 'react';
import { View, Text, TextInput, StyleSheet, Alert } from 'react-native';
import * as Location from 'expo-location';
import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';

export default function LocationSetupScreen({ route, navigation }) {
  const prev = route.params || {};
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('New Delhi');
  const [coords, setCoords] = useState({ latitude: 28.6139, longitude: 77.209 });

  async function detectGps() {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return Alert.alert('Permission Denied', 'Enable GPS to detect work area.');
    const pos = await Location.getCurrentPositionAsync({});
    setCoords({ latitude: pos.coords.latitude, longitude: pos.coords.longitude });
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Working Location Setup</Text>
      <PrimaryButton title="Detect Current GPS Location" variant="secondary" onPress={detectGps} style={{ marginVertical: 14 }} />
      <TextInput style={styles.input} placeholder="Work Area / Locality" value={address} onChangeText={setAddress} />
      <TextInput style={styles.input} placeholder="City" value={city} onChangeText={setCity} />
      <PrimaryButton
        title="Next: Availability"
        onPress={() => navigation.navigate('AvailabilitySetup', { ...prev, ...coords, address: address || city, city })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  input: { backgroundColor: '#FFFFFF', borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, height: 48, paddingHorizontal: 14, marginBottom: 14 },
});
