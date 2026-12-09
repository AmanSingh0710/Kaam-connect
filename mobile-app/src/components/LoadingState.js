import React from 'react';
import { View, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../utils/constants';

export default function LoadingState({ message = 'Loading...', fullScreen = true }) {
  return (
    <View
      style={[styles.container, !fullScreen && styles.inlineContainer]}
      accessibilityRole="progressbar"
      accessibilityLabel={message}
      accessibilityState={{ busy: true }}
    >
      <View style={styles.loaderBox}>
        <ActivityIndicator size="large" color={COLORS.primary} />
        <Text style={styles.message}>{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: COLORS.background,
  },
  inlineContainer: {
    flex: 0,
    minHeight: 120,
  },
  loaderBox: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    borderRadius: 18,
  },
  message: {
    marginTop: 14,
    fontSize: 14,
    fontWeight: '500',
    color: COLORS.muted,
    textAlign: 'center',
  },
});