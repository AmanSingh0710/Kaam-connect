import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, LABOUR_CATEGORIES } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import LabourCard from '../../components/LabourCard';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

export default function CustomerHomeScreen({ navigation }) {
  const { language, t } = useLanguage();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [locationLabel, setLocationLabel] = useState('Detecting GPS...');
  const [coords, setCoords] = useState({ lat: 28.6139, lng: 77.209 });
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const pos = await Location.getCurrentPositionAsync({});
          setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
          setLocationLabel(`${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)}`);
        } else {
          setLocationLabel('New Delhi (Default)');
        }
      } catch {
        setLocationLabel('New Delhi (Default)');
      }
    })();
  }, []);

  useEffect(() => {
    fetchNearby();
  }, [selectedCategory, coords]);

  async function fetchNearby() {
    setLoading(true);
    try {
      const res = await api.get('/labour/search', {
        params: {
          lat: coords.lat,
          lng: coords.lng,
          category: selectedCategory,
          search: search.trim() || undefined,
        },
      });
      setWorkers(res.data.labourers || []);
    } catch {
      setWorkers([]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <View style={styles.header}>
        <View style={styles.locRow}>
          <Ionicons name="location" size={18} color={COLORS.primary} />
          <Text style={styles.locText} numberOfLines={1}>{locationLabel}</Text>
        </View>
        <TouchableOpacity onPress={() => navigation.navigate('SearchFilter')}>
          <Ionicons name="options-outline" size={22} color={COLORS.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={COLORS.muted} />
        <TextInput
          style={styles.searchInput}
          value={search}
          onChangeText={setSearch}
          onSubmitEditing={fetchNearby}
          placeholder={t('searchPlaceholder')}
        />
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Popular Categories</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CategorySelect')}>
          <Text style={styles.linkText}>See All</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 18 }}>
        {LABOUR_CATEGORIES.slice(0, 6).map((cat) => {
          const active = selectedCategory === cat.id;
          return (
            <TouchableOpacity
              key={cat.id}
              onPress={() => setSelectedCategory(active ? 'All' : cat.id)}
              style={[styles.catCard, active && styles.catCardActive]}
            >
              <Ionicons name={cat.icon} size={20} color={active ? '#FFFFFF' : COLORS.primary} />
              <Text style={[styles.catLabel, active && { color: '#FFFFFF' }]}>
                {language === 'hi' ? cat.hi : cat.en}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <Text style={styles.sectionTitle}>{t('nearbyWorkers')}</Text>
      {loading ? (
        <LoadingState message="Finding verified workers near you..." />
      ) : workers.length === 0 ? (
        <EmptyState title="No nearby workers found" subtitle="Try expanding your category or rate filters." />
      ) : (
        workers.map((w) => (
          <LabourCard
            key={w.userId?._id || w.userId}
            worker={w}
            onViewProfile={() => navigation.navigate('LabourProfile', { labourId: w.userId?._id || w.userId, worker: w })}
            onBookNow={() => navigation.navigate('BookingForm', { worker: w })}
          />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background, padding: 16 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  locRow: { flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 },
  locText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#FFFFFF', borderRadius: 12, paddingHorizontal: 14, height: 46, borderWidth: 1, borderColor: COLORS.border, marginBottom: 18 },
  searchInput: { flex: 1, fontSize: 14 },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text, marginBottom: 10 },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  catCard: { backgroundColor: '#FFFFFF', borderRadius: 14, paddingVertical: 12, paddingHorizontal: 14, marginRight: 10, alignItems: 'center', borderWidth: 1, borderColor: COLORS.border, minWidth: 96 },
  catCardActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catLabel: { fontSize: 12, fontWeight: '600', color: COLORS.text, marginTop: 6 },
});
