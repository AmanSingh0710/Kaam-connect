import React from 'react';
import { TouchableOpacity, Text, ActivityIndicator, StyleSheet } from 'react-native';
import { COLORS } from '../utils/constants';

const VARIANTS = {
  primary: { backgroundColor: COLORS.primary, textColor: '#FFFFFF' },
  secondary: { backgroundColor: COLORS.secondary, textColor: '#FFFFFF' },
  danger: { backgroundColor: COLORS.danger, textColor: '#FFFFFF' },
};

export default function PrimaryButton({
  title = 'Continue',
  onPress,
  loading = false,
  variant = 'primary',
  disabled = false,
  style,
}) {
  const currentVariant = VARIANTS[variant] || VARIANTS.primary;
  const isDisabled = disabled || loading || !onPress;

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={[
        styles.button,
        { backgroundColor: currentVariant.backgroundColor },
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={currentVariant.textColor} />
      ) : (
        <Text style={[styles.label, { color: currentVariant.textColor }]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
  },
  label: {
    fontSize: 15,
    fontWeight: '700',
    textAlign: 'center',
  },
  disabled: {
    opacity: 0.5,
  },
});