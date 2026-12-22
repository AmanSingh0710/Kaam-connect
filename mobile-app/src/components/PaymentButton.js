
import React, { useRef, useState } from 'react';
import {
  TouchableOpacity,
  Text,
  ActivityIndicator,
  Alert,
} from 'react-native';

import RazorpayCheckout from 'react-native-razorpay';

import {
  createPaymentOrder,
  verifyPayment,
} from '../services/paymentService';

export default function PaymentButton({
  booking,
  onPaymentSuccess,
}) {
  const [loading, setLoading] = useState(false);
  const paymentInProgress = useRef(false);

  const handlePayment = async () => {
    if (paymentInProgress.current) return;

    paymentInProgress.current = true;
    try {
      setLoading(true);

      const order = await createPaymentOrder(booking._id);
      if (
        !order.success ||
        typeof order.orderId !== 'string' ||
        !Number.isSafeInteger(order.amount) ||
        order.amount <= 0 ||
        order.currency !== 'INR' ||
        typeof order.keyId !== 'string' ||
        !order.keyId
      ) {
        throw new Error('Invalid payment order response');
      }

      const result = await RazorpayCheckout.open({
        key: order.keyId,
        amount: String(order.amount),
        currency: order.currency,
        order_id: order.orderId,
        name: 'KaamConnect',
        description: 'Labour Service Booking',
        theme: {
          color: '#2563EB',
        },
      });

      const verification = await verifyPayment({
        razorpay_order_id: result.razorpay_order_id,
        razorpay_payment_id: result.razorpay_payment_id,
        razorpay_signature: result.razorpay_signature,
      });

      if (!verification.success || verification.paymentStatus !== 'paid_online') {
        throw new Error('Payment verification is pending');
      }
      Alert.alert(
        'Payment Successful',
        'Your booking payment has been verified.'
      );
      onPaymentSuccess?.();

    } catch (error) {
      const description = typeof error?.description === 'string' ? error.description : '';
      const message =
        error?.response?.data?.message ||
        (description.toLowerCase().includes('cancel')
          ? 'Checkout was cancelled.'
          : 'Payment could not be confirmed.');
      Alert.alert(
        'Payment Status',
        `${message}\n\nIf money was deducted, refresh the booking status before trying again.`
      );

    } finally {
      paymentInProgress.current = false;
      setLoading(false);
    }
  };

  if (
    booking.bookingStatus !== 'confirmed' ||
    booking.commissionStatus !== 'charged' ||
    booking.paymentStatus !== 'unpaid'
  ) {
    return null;
  }

  return (
    <TouchableOpacity
      onPress={handlePayment}
      disabled={loading}
      style={{
        backgroundColor: '#2563EB',
        padding: 16,
        borderRadius: 12,
        alignItems: 'center',
        opacity: loading ? 0.7 : 1,
      }}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" />
      ) : (
        <Text style={{
          color: '#FFFFFF',
          fontWeight: '700',
          fontSize: 16,
        }}>
          Pay ₹{Number(booking.estimatedTotal)}
        </Text>
      )}
    </TouchableOpacity>
  );
}
