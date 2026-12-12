import React, { useEffect, useState, useCallback } from 'react';
import { View, Text, TextInput, ScrollView, TouchableOpacity, StyleSheet, RefreshControl, StatusBar } from 'react-native';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';

import { COLORS, LABOUR_CATEGORIES } from '../../utils/constants';
import { useLanguage } from '../../context/LanguageContext';
import api from '../../services/api';
import LabourCard from '../../components/LabourCard';
import LoadingState from '../../components/LoadingState';
import EmptyState from '../../components/EmptyState';

const YELLOW = '#FFC928';
const DARK = '#242424';
const MUTED = '#858585';
const LIGHT = '#FFF9E6';

const QUICK_SERVICES = [
  { name: 'Plumber', icon: 'water-outline' },
  { name: 'Electrician', icon: 'flash-outline' },
  { name: 'Painter', icon: 'color-palette-outline' },
  { name: 'Carpenter', icon: 'hammer-outline' },
  { name: 'Cleaning', icon: 'sparkles-outline' },
  { name: 'Other', icon: 'construct-outline' },
];

export default function CustomerHomeScreen({ navigation }) {
  const { language, t } = useLanguage();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [locationLabel, setLocationLabel] = useState('Detecting location...');
  const [coords, setCoords] = useState({ lat: 28.6139, lng: 77.209 });
  const [workers, setWorkers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let mounted = true;

    async function detectLocation() {
      try {
        const { status } = await Location.requestForegroundPermissionsAsync();

        if (status === 'granted') {
          const position = await Location.getCurrentPositionAsync({});
          if (!mounted) return;

          setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });

          try {
            const addresses = await Location.reverseGeocodeAsync({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
            });
            const address = addresses?.[0];

            if (mounted) {
              setLocationLabel(
                [address?.district, address?.city, address?.region]
                  .filter(Boolean)
                  .filter((value, index, array) => array.indexOf(value) === index)
                  .join(', ') || 'Current location'
              );
            }
          } catch {
            if (mounted) setLocationLabel('Current location');
          }
        } else if (mounted) {
          setLocationLabel('New Delhi (Default)');
        }
      } catch {
        if (mounted) setLocationLabel('New Delhi (Default)');
      }
    }

    detectLocation();
    return () => { mounted = false; };
  }, []);

  const fetchNearby = useCallback(async () => {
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
    } catch (error) {
      console.warn('Worker search failed:', error.message);
      setWorkers([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [coords, selectedCategory, search]);

  useEffect(() => {
    fetchNearby();
  }, [fetchNearby]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchNearby();
  };

  const openCategory = (category) => {
    setSelectedCategory(category);
    setSearch('');
  };

  const openBookingType = (bookingType) => {
    navigation.navigate('CategorySelect', { bookingType });
  };

  const getCategoryIcon = (categoryName) => {
    const item = QUICK_SERVICES.find(
      (service) => service.name.toLowerCase() === categoryName.toLowerCase()
    );
    return item?.icon || 'construct-outline';
  };

  return (
    <View style={styles.container}>
      <StatusBar backgroundColor="#FFFFFF" barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={YELLOW} colors={[YELLOW]}/>}
        contentContainerStyle={styles.scrollContent}
      >
        {/* LOCATION HEADER */}
        <View style={styles.topHeader}>
          <View style={styles.brandArea}>
            <View style={styles.logo}><Ionicons name="briefcase" size={22} color="#FFFFFF" /></View>
            <View>
              <Text style={styles.brandName}>KaamConnect</Text>
              <Text style={styles.brandTagline}>Services at your doorstep</Text>
            </View>
          </View>

          <TouchableOpacity style={styles.notificationButton} onPress={() => navigation.navigate('MyBookings')}>
            <Ionicons name="notifications-outline" size={23} color={DARK} />
          </TouchableOpacity>
        </View>

        {/* LOCATION */}
        <TouchableOpacity style={styles.locationContainer} onPress={() => navigation.navigate('SearchFilter')}>
          <Ionicons name="location" size={19} color={YELLOW} />
          <View style={{ flex: 1 }}>
            <Text style={styles.locationHeading}>YOUR LOCATION</Text>
            <Text style={styles.locationText} numberOfLines={1}>{locationLabel}</Text>
          </View>
          <Ionicons name="chevron-down" size={19} color={MUTED} />
        </TouchableOpacity>

        {/* HERO SECTION */}
        <View style={styles.heroSection}>
          <Text style={styles.heroTitle}>What do you need{'\n'}help with today?</Text>
          <Text style={styles.heroSubtitle}>Find trusted local professionals near you.</Text>

          {/* SEARCH */}
          <View style={styles.searchContainer}>
            <Ionicons name="search" size={21} color={MUTED} />
            <TextInput
              style={styles.searchInput}
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={fetchNearby}
              returnKeyType="search"
              placeholder="Plumber, electrician, painter..."
              placeholderTextColor="#98A2B3"
            />
            <TouchableOpacity onPress={() => navigation.navigate('SearchFilter')}>
              <Ionicons name="options-outline" size={22} color={YELLOW} />
            </TouchableOpacity>
          </View>
        </View>

        {/* BOOKING OPTIONS */}
        <View style={styles.sectionHeader}><Text style={styles.sectionTitle}>Book a Worker</Text></View>

        <View style={styles.bookingRow}>
          <TouchableOpacity style={styles.bookingCard} activeOpacity={0.85} onPress={() => openBookingType('hourly')}>
            <View style={styles.bookingIcon}><Ionicons name="time-outline" size={27} color={YELLOW} /></View>
            <Text style={styles.bookingTitle}>Hourly Booking</Text>
            <Text style={styles.bookingSubtitle}>Hire workers by the hour</Text>
            <View style={styles.bookingArrow}><Ionicons name="arrow-forward" size={17} color={YELLOW} /></View>
          </TouchableOpacity>

          <TouchableOpacity style={styles.bookingCard} activeOpacity={0.85} onPress={() => openBookingType('daily')}>
            <View style={[styles.bookingIcon, styles.greenIcon]}><Ionicons name="calendar-outline" size={27} color="#079455" /></View>
            <Text style={styles.bookingTitle}>Daily Booking</Text>
            <Text style={styles.bookingSubtitle}>Hire workers for a full day</Text>
            <View style={styles.bookingArrow}><Ionicons name="arrow-forward" size={17} color={YELLOW} /></View>
          </TouchableOpacity>
        </View>

        {/* CATEGORIES */}
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Popular Services</Text>
          <TouchableOpacity onPress={() => navigation.navigate('CategorySelect')}><Text style={styles.seeAll}>See all →</Text></TouchableOpacity>
        </View>

        <View style={styles.categoryGrid}>
          {LABOUR_CATEGORIES.slice(0, 8).map((cat) => {
            const active = selectedCategory === cat.id;

            return (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoryItem, active && styles.activeCategoryItem]}
                onPress={() => openCategory(active ? 'All' : cat.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.categoryIcon, active && styles.activeCategoryIcon]}>
                  <Ionicons name={cat.icon} size={25} color={active ? '#FFFFFF' : YELLOW} />
                </View>
                <Text style={[styles.categoryName, active && styles.activeCategoryName]} numberOfLines={1}>
                  {language === 'hi' ? cat.hi : cat.en}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* NEARBY WORKERS */}
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitle}>Workers Near You</Text>
            <Text style={styles.sectionSubtitle}>Find professionals available in your area</Text>
          </View>
          <TouchableOpacity onPress={fetchNearby}><Ionicons name="refresh-outline" size={23} color={YELLOW} /></TouchableOpacity>
        </View>

        {loading ? (
          <LoadingState message="Finding verified workers near you..." />
        ) : workers.length === 0 ? (
          <EmptyState title="No nearby workers found" subtitle="Try another service or refresh to search again." />
        ) : (
          workers.map((worker) => (
            <LabourCard
              key={worker.userId?._id || worker.userId}
              worker={worker}
              onViewProfile={() => navigation.navigate('LabourProfile', { labourId: worker.userId?._id || worker.userId, worker })}
              onBookNow={() => navigation.navigate('BookingForm', { worker })}
            />
          ))
        )}

        {/* WORKER JOIN BANNER */}
        <View style={styles.workerBanner}>
          <View style={styles.workerBannerContent}>
            <Text style={styles.workerBannerTitle}>Are you a skilled worker?</Text>
            <Text style={styles.workerBannerSubtitle}>Join KaamConnect and find work opportunities near you.</Text>
            <TouchableOpacity style={styles.workerButton} onPress={() => navigation.navigate('Profile')}>
              <Text style={styles.workerButtonText}>Explore Worker Opportunities</Text>
              <Ionicons name="arrow-forward" size={17} color={YELLOW} />
            </TouchableOpacity>
          </View>
          <Ionicons name="people-outline" size={62} color="rgba(255,255,255,0.8)" />
        </View>

        <Text style={styles.footerText}>KaamConnect • Connecting people with skilled workers</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F7F9FC' },
  scrollContent: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 35 },
  topHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  brandArea: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  logo: { width: 43, height: 43, borderRadius: 13, backgroundColor: YELLOW, alignItems: 'center', justifyContent: 'center' },
  brandName: { fontSize: 19, fontWeight: '800', color: DARK, letterSpacing: -0.5 },
  brandTagline: { fontSize: 11, color: MUTED, marginTop: 2 },
  notificationButton: { width: 43, height: 43, borderRadius: 14, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: '#EAECF0' },
  locationContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 14, padding: 13, gap: 11, marginBottom: 22, borderWidth: 1, borderColor: '#EAECF0' },
  locationHeading: { fontSize: 10, fontWeight: '800', color: MUTED, letterSpacing: 0.8 },
  locationText: { fontSize: 13, fontWeight: '700', color: DARK, marginTop: 3 },
  heroSection: { backgroundColor: '#EAF1FF', borderRadius: 22, padding: 19, marginBottom: 25 },
  heroTitle: { fontSize: 27, lineHeight: 35, fontWeight: '800', color: DARK, letterSpacing: -0.7 },
  heroSubtitle: { fontSize: 13, color: '#475467', marginTop: 8, marginBottom: 18 },
  searchContainer: { height: 53, flexDirection: 'row', alignItems: 'center', backgroundColor: '#FFFFFF', borderRadius: 13, paddingHorizontal: 14, gap: 10 },
  searchInput: { flex: 1, fontSize: 13, color: DARK },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 13, marginTop: 4 },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: DARK, letterSpacing: -0.3 },
  sectionSubtitle: { fontSize: 12, color: MUTED, marginTop: 4 },
  seeAll: { color: YELLOW, fontWeight: '700', fontSize: 13 },
  bookingRow: { flexDirection: 'row', gap: 12, marginBottom: 26 },
  bookingCard: { flex: 1, backgroundColor: '#FFFFFF', borderRadius: 17, padding: 14, borderWidth: 1, borderColor: '#EAECF0', minHeight: 156 },
  bookingIcon: { width: 47, height: 47, borderRadius: 14, backgroundColor: '#EAF1FF', alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  greenIcon: { backgroundColor: '#E7F8EF' },
  bookingTitle: { fontSize: 13, fontWeight: '800', color: DARK },
  bookingSubtitle: { fontSize: 11, lineHeight: 16, color: MUTED, marginTop: 5 },
  bookingArrow: { position: 'absolute', right: 12, bottom: 12 },
  categoryGrid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: 26 },
  categoryItem: { width: '23%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FFFFFF', borderRadius: 15, borderWidth: 1, borderColor: '#EAECF0', paddingVertical: 12, marginBottom: 10 },
  activeCategoryItem: { borderColor: YELLOW, backgroundColor: '#F0F5FF' },
  categoryIcon: { width: 45, height: 45, borderRadius: 14, backgroundColor: '#EAF1FF', alignItems: 'center', justifyContent: 'center', marginBottom: 7 },
  activeCategoryIcon: { backgroundColor: YELLOW },
  categoryName: { fontSize: 10, fontWeight: '700', color: DARK },
  activeCategoryName: { color: YELLOW },
  workerBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: '#155EEF', borderRadius: 19, padding: 18, marginTop: 12, marginBottom: 20 },
  workerBannerContent: { flex: 1, paddingRight: 8 },
  workerBannerTitle: { fontSize: 17, fontWeight: '800', color: '#FFFFFF' },
  workerBannerSubtitle: { fontSize: 11, color: '#EAF1FF', lineHeight: 17, marginTop: 6, marginBottom: 13 },
  workerButton: { backgroundColor: '#FFFFFF', borderRadius: 10, paddingHorizontal: 11, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', gap: 6 },
  workerButtonText: { fontSize: 10, fontWeight: '800', color: YELLOW },
  footerText: { textAlign: 'center', fontSize: 10, color: MUTED, marginTop: 5 },
});