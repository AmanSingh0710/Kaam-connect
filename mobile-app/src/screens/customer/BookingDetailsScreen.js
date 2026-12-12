
import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';

import RazorpayCheckout from 'react-native-razorpay';

import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';

export default function BookingDetailsScreen({ route, navigation }) {
  const [booking, setBooking] = useState(route.params.booking);
  const [processing, setProcessing] = useState(false);

  async function handlePayment() {
    if (processing) return;

    try {
      setProcessing(true);

      // Step 1: Create Razorpay order through backend.
      const orderResponse = await api.post(
        '/payments/create-order',
        {
          bookingId: booking._id,
        }
      );

      const {
        orderId,
        amount,
        currency,
        keyId,
      } = orderResponse.data;

      if (!orderId || !amount || !keyId) {
        throw new Error('Invalid payment order response');
      }

      setBooking((previous) => ({
        ...previous,
        paymentStatus: 'payment_pending',
      }));

      // Step 2: Open Razorpay checkout.
      const options = {
        description: 'KaamConnect Worker Service Charge',
        currency,
        key: keyId,
        amount,
        order_id: orderId,
        name: 'KaamConnect',
        theme: {
          color: COLORS.primary,
        },
      };

      const razorpayResponse = await RazorpayCheckout.open(options);

      // Step 3: Verify payment on backend.
      const verificationResponse = await api.post(
        '/payments/verify',
        {
          razorpay_order_id: razorpayResponse.razorpay_order_id,
          razorpay_payment_id: razorpayResponse.razorpay_payment_id,
          razorpay_signature: razorpayResponse.razorpay_signature,
        }
      );

      if (!verificationResponse.data.success) {
        throw new Error('Payment verification is pending');
      }

      // Step 4: Update local booking state.
      setBooking((previous) => ({
        ...previous,
        paymentStatus: 'paid_online',
      }));

      Alert.alert(
        'Payment Successful',
        'Your worker service charge has been paid successfully.',
        [
          {
            text: 'OK',
            onPress: () => navigation.goBack(),
          },
        ]
      );
    } catch (error) {
      console.error('KaamConnect payment error:', error);

      const message =
        error?.response?.data?.message ||
        error?.description ||
        error?.message ||
        'Payment could not be completed.';

      Alert.alert(
        'Payment Status',
        `${message}\n\nIf money was deducted, please do not pay again until the payment status is checked.`
      );
    } finally {
      setProcessing(false);
    }
  }

  async function handleCancel() {
    try {
      const res = await api.post(
        `/bookings/${booking._id}/cancel`,
        {
          reason: 'Schedule changed',
        }
      );

      Alert.alert('Updated', res.data.message);
      navigation.goBack();
    } catch (error) {
      Alert.alert(
        'Error',
        error?.response?.data?.message || error.message
      );
    }
  }

  const canPay =
    booking.bookingStatus === 'confirmed' &&
    booking.commissionStatus === 'charged' &&
    ['unpaid', 'payment_pending'].includes(
      booking.paymentStatus
    );

  return (
    <ScrollView style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>
          {booking.category}
        </Text>

        <Text style={styles.meta}>
          Booking Status: {booking.bookingStatus}
        </Text>

        <Text style={styles.meta}>
          Payment Status: {booking.paymentStatus}
        </Text>

        <Text style={styles.meta}>
          Slot: {booking.bookingDate} at {booking.startTime}
        </Text>

        <Text style={styles.meta}>
          Work Address: {booking.workAddress}
        </Text>

        <Text style={styles.meta}>
          Job Notes: {booking.jobDescription}
        </Text>

        <Text style={styles.charge}>
          Worker Service Charge: ₹{booking.estimatedTotal}
        </Text>

        <Text style={styles.commission}>
          Platform Commission: ₹{booking.platformFeeInr || 10}
          {' '}(Paid through wallet)
        </Text>
      </View>

      {canPay && (
        <PrimaryButton
          title={processing ? 'Processing Payment...' : 'Pay Now'}
          onPress={handlePayment}
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.paymentStatus === 'paid_online' && (
        <View style={styles.successBox}>
          <Text style={styles.successText}>
            Payment completed successfully.
          </Text>
        </View>
      )}

      {booking.canCall && (
        <PrimaryButton
          title="Contact Accepted Worker"
          onPress={() =>
            navigation.navigate('ContactLabourer', {
              bookingId: booking._id,
            })
          }
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.bookingStatus === 'in_progress' && (
        <PrimaryButton
          title="View Work Completion OTP"
          variant="secondary"
          onPress={() =>
            navigation.navigate('WorkCompletionStatus', {
              booking,
            })
          }
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.bookingStatus === 'completed' && (
        <PrimaryButton
          title="Rate & Review Worker"
          onPress={() =>
            navigation.navigate('RatingsReviews', {
              bookingId: booking._id,
            })
          }
          style={{ marginBottom: 10 }}
        />
      )}

      {['pending', 'confirmed'].includes(
        booking.bookingStatus
      ) && booking.paymentStatus === 'unpaid' && (
        <PrimaryButton
          title="Cancel Booking"
          variant="danger"
          onPress={handleCancel}
        />
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    padding: 16,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
  },

  title: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },

  meta: {
    fontSize: 14,
    color: COLORS.muted,
    marginBottom: 6,
  },

  charge: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primary,
    marginTop: 8,
  },

  commission: {
    fontSize: 13,
    color: COLORS.muted,
    marginTop: 6,
  },

  successBox: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: '#E8F5E9',
    marginBottom: 12,
  },

  successText: {
    color: '#2E7D32',
    fontWeight: '700',
  },
});
