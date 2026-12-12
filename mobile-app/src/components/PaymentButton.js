
import React, { useState } from 'react';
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

  const handlePayment = async () => {
    try {
      setLoading(true);

      // Create order on backend
      const order = await createPaymentOrder(booking._id);

      if (!order.success) {
        throw new Error('Unable to create payment order');
      }

      // Open Razorpay checkout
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

      // Verify on backend
      const verification = await verifyPayment({
        razorpay_order_id: result.razorpay_order_id,
        razorpay_payment_id: result.razorpay_payment_id,
        razorpay_signature: result.razorpay_signature,
      });

      if (verification.success) {
        Alert.alert(
          'Payment Successful',
          'Your booking payment has been verified.'
        );

        onPaymentSuccess?.();
      }

    } catch (error) {
      console.log('Payment error:', error);

      Alert.alert(
        'Payment Status',
        'Payment could not be confirmed. Please refresh your booking status before trying again.'
      );

    } finally {
      setLoading(false);
    }
  };

  if (
    booking.bookingStatus !== 'accepted' ||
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
          Pay ₹{Number(booking.estimatedTotal) +
            Number(booking.platformFeeInr || 10)}
        </Text>
      )}
    </TouchableOpacity>
  );
}
