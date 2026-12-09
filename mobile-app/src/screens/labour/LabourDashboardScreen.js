import React, { useCallback, useState } from 'react';
import { View, Text, Switch, ScrollView, TouchableOpacity, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api from '../../services/api';
import { COLORS } from '../../utils/constants';
import { useAuth } from '../../context/AuthContext';

export default function LabourDashboardScreen({ navigation }) {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(true);
  const [walletBalance, setWalletBalance] = useState(0);
  const [bookings, setBookings] = useState([]);

  const loadData = useCallback(async () => {
    try {
      const [wRes, bRes] = await Promise.all([api.get('/wallet'), api.get('/bookings/my')]);
      setWalletBalance(wRes.data.wallet?.balance ?? 0);
      setBookings(bRes.data.bookings || []);
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { loadData(); }, [loadData]));

  async function handleToggle(val) {
    setIsOnline(val);
    try {
      await api.patch('/labour/availability', { isOnline: val });
    } catch (err) {
      Alert.alert('Error', err.message);
    }
  }

  const pendingCount = bookings.filter((b) => b.bookingStatus === 'pending').length;
  const activeCount = bookings.filter((b) => ['confirmed', 'in_progress'].includes(b.bookingStatus)).length;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <View style={styles.row}>
          <View>
            <Text style={styles.greeting}>Namaste, {user?.name}</Text>
            <Text style={styles.meta}>{isOnline ? 'Receiving nearby booking requests' : 'Currently offline'}</Text>
          </View>
          <Switch value={isOnline} onValueChange={handleToggle} trackColor={{ true: COLORS.success }} />
        </View>
      </View>

      <View style={styles.walletCard}>
        <Text style={styles.walletLabel}>Platform Wallet Balance</Text>
        <Text style={styles.walletValue}>₹{walletBalance}</Text>
        <Text style={styles.walletHint}>₹10 is deducted per accepted booking</Text>
        <TouchableOpacity onPress={() => navigation.navigate('EarningsDashboard')} style={styles.topupBtn}>
          <Text style={styles.topupText}>Manage Wallet & Top Up</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsRow}>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('BookingRequests')}>
          <Text style={styles.statNum}>{pendingCount}</Text>
          <Text style={styles.statLabel}>New Requests</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.statCard} onPress={() => navigation.navigate('ActiveWork')}>
          <Text style={styles.statNum}>{activeCount}</Text>
          <Text style={styles.statLabel}>Active Jobs</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  card: { backgroundColor: '#FFFFFF', borderRadius: 16, padding: 16, borderWidth: 1, borderColor: COLORS.border, marginBottom: 14 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  meta: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
  walletCard: { backgroundColor: COLORS.primary, borderRadius: 16, padding: 18, marginBottom: 14 },
  walletLabel: { color: '#DBEAFE', fontSize: 13, fontWeight: '600' },
  walletValue: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 4 },
  walletHint: { color: '#DBEAFE', fontSize: 12, marginTop: 4 },
  topupBtn: { marginTop: 12, backgroundColor: '#FFFFFF', alignSelf: 'flex-start', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 10 },
  topupText: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },
  statsRow: { flexDirection: 'row', gap: 12 },
  statCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 16, borderWidth: 1, borderColor: COLORS.border },
  statNum: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  statLabel: { fontSize: 13, color: COLORS.muted, marginTop: 4 },
});
