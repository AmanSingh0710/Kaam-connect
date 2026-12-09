import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/constants';

export default function LabourCard({ worker = {}, onViewProfile, onBookNow }) {
  const [imageError, setImageError] = useState(false);

  const name = worker.workerName || worker.userId?.name || 'Worker';
  const category = worker.primaryCategory || 'General Services';
  const experience = Number(worker.experience) || 0;
  const rating = Number(worker.averageRating) || 0;
  const reviews = Number(worker.totalReviews) || 0;
  const hourlyRate = Number(worker.hourlyRate) || 0;
  const dailyRate = Number(worker.dailyRate) || 0;
  const isAvailable = worker.availability?.isOnline !== false;
  const isVerified = worker.isApproved === true;
  const profileImage = worker.profileImage;
  const statusColor = isAvailable ? COLORS.success : COLORS.muted;

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <View style={styles.avatarContainer}>
          {profileImage && !imageError ? (
            <Image
              source={{ uri: profileImage }}
              style={styles.avatar}
              onError={() => setImageError(true)}
              accessibilityLabel={`${name} profile photo`}
            />
          ) : (
            <Ionicons name="person" size={30} color={COLORS.muted} />
          )}
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            {isVerified && (
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={COLORS.success}
                accessibilityLabel="Verified worker"
              />
            )}
          </View>
          <Text style={styles.category} numberOfLines={1}>
            {category}
          </Text>
          <Text style={styles.meta}>
            {experience} {experience === 1 ? 'year' : 'years'} experience
            {worker.distanceKm != null ? ` · ${Number(worker.distanceKm).toFixed(1)} km away` : ''}
          </Text>
          <View style={styles.ratingRow}>
            <Ionicons name="star" size={14} color="#F59E0B" />
            <Text style={styles.rating}>{rating > 0 ? rating.toFixed(1) : 'New'}</Text>
            <Text style={styles.reviews}>({reviews} reviews)</Text>
          </View>
          <View style={styles.availabilityRow}>
            <View style={[styles.statusDot, { backgroundColor: statusColor }]} />
            <Text style={[styles.availabilityText, { color: statusColor }]}>
              {isAvailable ? 'Available' : 'Offline'}
            </Text>
          </View>
        </View>
      </View>
      <View style={styles.divider} />
      <View style={styles.rateRow}>
        <View style={styles.rateBox}>
          <Text style={styles.rateLabel}>Hourly Rate</Text>
          <Text style={styles.rateValue}>
            ₹{hourlyRate.toLocaleString('en-IN')}
            <Text style={styles.rateUnit}> /hr</Text>
          </Text>
        </View>
        <View style={styles.rateBox}>
          <Text style={styles.rateLabel}>Daily Rate</Text>
          <Text style={styles.rateValue}>
            ₹{dailyRate.toLocaleString('en-IN')}
            <Text style={styles.rateUnit}> /day</Text>
          </Text>
        </View>
      </View>
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.outlineBtn}
          onPress={onViewProfile}
          disabled={!onViewProfile}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel={`View ${name} profile`}
        >
          <Text style={styles.outlineText}>View Profile</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.primaryBtn, !isAvailable && styles.disabledBtn]}
          onPress={onBookNow}
          disabled={!isAvailable || !onBookNow}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={`Book ${name}`}
          accessibilityState={{ disabled: !isAvailable || !onBookNow }}
        >
          <Text style={styles.primaryText}>Book Now</Text>
          <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: 18,
    padding: 16,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  avatarContainer: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  info: {
    flex: 1,
    marginLeft: 13,
    minWidth: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  name: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.text,
  },
  category: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
    marginTop: 3,
  },
  meta: {
    fontSize: 12,
    color: COLORS.muted,
    marginTop: 5,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
    gap: 4,
  },
  rating: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  reviews: {
    fontSize: 12,
    color: COLORS.muted,
  },
  availabilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 7,
    gap: 6,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  availabilityText: {
    fontSize: 12,
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.border,
    marginVertical: 14,
  },
  rateRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rateBox: {
    flex: 1,
    padding: 11,
    borderRadius: 12,
    backgroundColor: COLORS.background,
  },
  rateLabel: {
    fontSize: 11,
    color: COLORS.muted,
  },
  rateValue: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.text,
    marginTop: 5,
  },
  rateUnit: {
    fontSize: 11,
    fontWeight: '500',
    color: COLORS.muted,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  outlineBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  outlineText: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 13,
  },
  primaryBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  primaryText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  disabledBtn: {
    opacity: 0.5,
  },
});