
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AppState,
  View,
  Text,
  ScrollView,
  StyleSheet,
  Alert,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import RazorpayCheckout from 'react-native-razorpay';

import PrimaryButton from '../../components/PrimaryButton';
import { COLORS } from '../../utils/constants';
import api from '../../services/api';
import {
  createPaymentOrder,
  verifyPayment,
} from '../../services/paymentService';

export default function BookingDetailsScreen({ route, navigation }) {
  const [booking, setBooking] = useState(route.params.booking);
  const [processing, setProcessing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState('');
  const [checkoutCancelled, setCheckoutCancelled] = useState(false);
  const paymentInProgress = useRef(false);

  const refreshBooking = useCallback(async () => {
    setRefreshing(true);
    setRefreshError('');
    try {
      const response = await api.get('/bookings/my');
      const latestBooking = response.data.bookings?.find(
        (item) => item._id === route.params.booking._id
      );
      if (!latestBooking) {
        throw new Error('Booking was not found in the customer account.');
      }
      setBooking(latestBooking);
      if (latestBooking.paymentStatus !== 'payment_pending') {
        setCheckoutCancelled(false);
      }
      return latestBooking;
    } catch {
      setRefreshError('Unable to refresh booking status. Check your connection and try again.');
      return null;
    } finally {
      setRefreshing(false);
    }
  }, [route.params.booking._id]);

  useFocusEffect(
    useCallback(() => {
      void refreshBooking();
    }, [refreshBooking])
  );

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        void refreshBooking();
      }
    });
    return () => subscription.remove();
  }, [refreshBooking]);

  async function handlePayment() {
    if (paymentInProgress.current) return;

    paymentInProgress.current = true;
    try {
      setProcessing(true);

      // Step 1: Create Razorpay order through backend.
      const orderResponse = await createPaymentOrder(booking._id);
      const {
        success,
        orderId,
        amount,
        currency,
        keyId,
      } = orderResponse;

      if (
        !success ||
        typeof orderId !== 'string' ||
        !orderId ||
        !Number.isSafeInteger(amount) ||
        amount <= 0 ||
        currency !== 'INR' ||
        typeof keyId !== 'string' ||
        !keyId
      ) {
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
        amount: String(amount),
        order_id: orderId,
        name: 'KaamConnect',
        theme: {
          color: COLORS.primary,
        },
      };

      const razorpayResponse = await RazorpayCheckout.open(options);

      // Step 3: Verify payment on backend.
      const verificationResponse = await verifyPayment({
        razorpay_order_id: razorpayResponse.razorpay_order_id,
        razorpay_payment_id: razorpayResponse.razorpay_payment_id,
        razorpay_signature: razorpayResponse.razorpay_signature,
      });

      if (
        !verificationResponse.success ||
        verificationResponse.paymentStatus !== 'paid_online'
      ) {
        throw new Error('Payment verification is pending');
      }

      // Step 4: Update local booking state.
      setBooking((previous) => ({
        ...previous,
        paymentStatus: 'paid_online',
      }));
      setCheckoutCancelled(false);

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
      const description = typeof error?.description === 'string' ? error.description : '';
      const wasCancelled = /cancel/i.test(description);
      setCheckoutCancelled(wasCancelled);
      const message =
        error?.response?.data?.message ||
        (wasCancelled ? 'Checkout was cancelled.' : 'Payment could not be completed.');

      Alert.alert(
        'Payment Status',
        `${message}\n\nIf money was deducted, please do not pay again until the payment status is checked.`
      );
      await refreshBooking();
    } finally {
      paymentInProgress.current = false;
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
    (booking.paymentStatus === 'unpaid' ||
      (booking.paymentStatus === 'payment_pending' && checkoutCancelled));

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
          title={
            processing
              ? 'Processing Payment...'
              : checkoutCancelled
                ? 'Retry Payment'
                : 'Pay Now'
          }
          onPress={handlePayment}
          loading={processing}
          disabled={processing || refreshing}
          style={{ marginBottom: 10 }}
        />
      )}

      {booking.paymentStatus === 'payment_pending' && (
        <>
          <Text style={styles.pendingText}>
            Payment status is being checked. Refresh before trying again.
          </Text>
          <PrimaryButton
            title={refreshing ? 'Refreshing...' : 'Refresh Payment Status'}
            onPress={refreshBooking}
            loading={refreshing}
            disabled={processing}
            variant="secondary"
            style={{ marginBottom: 10 }}
          />
        </>
      )}

      {refreshError ? <Text style={styles.errorText}>{refreshError}</Text> : null}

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

  pendingText: {
    fontSize: 13,
    color: COLORS.muted,
    marginBottom: 8,
  },

  errorText: {
    color: COLORS.danger,
    marginBottom: 12,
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
