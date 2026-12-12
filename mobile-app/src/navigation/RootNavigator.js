
import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { useAuth } from '../context/AuthContext';
import { COLORS } from '../utils/constants';
import LoadingState from '../components/LoadingState';

// Common screens
import SplashScreen from '../screens/common/SplashScreen';
import RoleSelectScreen from '../screens/common/RoleSelectScreen';
import OtpVerifyScreen from '../screens/common/OtpVerifyScreen';

// Authentication screens
import CustomerRegisterScreen from '../screens/customer/CustomerRegisterScreen';
import LabourRegisterScreen from '../screens/labour/LabourRegisterScreen';

// Navigation tabs
import CustomerTabs from './CustomerTabs';
import LabourTabs from './LabourTabs';

// Customer screens
import CategorySelectScreen from '../screens/customer/CategorySelectScreen';
import NearbyLabourersScreen from '../screens/customer/NearbyLabourersScreen';
import SearchFilterScreen from '../screens/customer/SearchFilterScreen';
import LabourProfileScreen from '../screens/customer/LabourProfileScreen';
import BookingFormScreen from '../screens/customer/BookingFormScreen';
import BookingConfirmationScreen from '../screens/customer/BookingConfirmationScreen';
import BookingDetailsScreen from '../screens/customer/BookingDetailsScreen';
import ContactLabourerScreen from '../screens/customer/ContactLabourerScreen';
import WorkCompletionStatusScreen from '../screens/customer/WorkCompletionStatusScreen';
import RatingsReviewsScreen from '../screens/customer/RatingsReviewsScreen';
import HelpSupportScreen from '../screens/customer/HelpSupportScreen';

// Labour screens
import LabourProfileSetupScreen from '../screens/labour/LabourProfileSetupScreen';
import IdentityUploadScreen from '../screens/labour/IdentityUploadScreen';
import SkillSelectionScreen from '../screens/labour/SkillSelectionScreen';
import RatesSetupScreen from '../screens/labour/RatesSetupScreen';
import LocationSetupScreen from '../screens/labour/LocationSetupScreen';
import AvailabilitySetupScreen from '../screens/labour/AvailabilitySetupScreen';
import VerificationPendingScreen from '../screens/labour/VerificationPendingScreen';
import LabourBookingDetailsScreen from '../screens/labour/LabourBookingDetailsScreen';
import CustomerContactScreen from '../screens/labour/CustomerContactScreen';
import CompleteWorkOtpScreen from '../screens/labour/CompleteWorkOtpScreen';
import CommissionHistoryScreen from '../screens/labour/CommissionHistoryScreen';

const Stack = createNativeStackNavigator();

const ROOT_SCREEN_OPTIONS = {
  headerStyle: { backgroundColor: COLORS.surface },
  headerTintColor: COLORS.text,
  headerTitleStyle: { fontSize: 17, fontWeight: '700' },
  headerShadowVisible: false,
  headerBackTitle: 'Back',
  contentStyle: { backgroundColor: COLORS.background },
  animation: 'slide_from_right',
  gestureEnabled: true,
};


function InvalidRoleScreen() {
  const { logout } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      await logout();
    } catch (error) {
      console.warn('Logout failed:', error.message);
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <View style={invalidStyles.container}>
      <Text style={invalidStyles.title}>Account role unavailable</Text>

      <Text style={invalidStyles.subtitle}>
        We couldn't identify your account type. Please sign in again.
      </Text>

      <TouchableOpacity
        style={invalidStyles.button}
        onPress={handleLogout}
        disabled={loggingOut}
      >
        <Text style={invalidStyles.buttonText}>
          {loggingOut ? 'Please wait...' : 'Logout'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

export default function RootNavigator() {
  const { user, loading, authError, sessionCheckFailed, restoreSession, } = useAuth();

  //GUEST MODE: If the app is in development mode, allow access to all screens without authentication
  if (__DEV__) {
    return (
      <NavigationContainer>
        <Stack.Navigator screenOptions={ROOT_SCREEN_OPTIONS}>
          <Stack.Screen
            name="CustomerTabs"
            component={CustomerTabs}
            options={{ headerShown: false }}
          />

          <Stack.Screen
            name="CategorySelect"
            component={CategorySelectScreen}
            options={{ title: 'Categories' }}
          />

          <Stack.Screen
            name="NearbyLabourers"
            component={NearbyLabourersScreen}
            options={{ title: 'Nearby Workers' }}
          />

          <Stack.Screen
            name="SearchFilter"
            component={SearchFilterScreen}
            options={{ title: 'Filters' }}
          />

          <Stack.Screen
            name="LabourProfile"
            component={LabourProfileScreen}
            options={{ title: 'Worker Profile' }}
          />

          <Stack.Screen
            name="BookingForm"
            component={BookingFormScreen}
            options={{ title: 'Book Worker' }}
          />

          <Stack.Screen
            name="HelpSupport"
            component={HelpSupportScreen}
            options={{ title: 'Help & Support' }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    );
  }
  //

  if (sessionCheckFailed) {
    return (
      <View style={invalidStyles.container}>
        <Text style={invalidStyles.title}>
          Connection unavailable
        </Text>

        <Text style={invalidStyles.subtitle}>
          {authError || 'Unable to restore your session.'}
        </Text>

        <TouchableOpacity
          style={invalidStyles.button}
          onPress={restoreSession}
        >
          <Text style={invalidStyles.buttonText}>
            Retry Connection
          </Text>
        </TouchableOpacity>
      </View>
    );
  }



  if (loading) {
    return <LoadingState message="Restoring KaamConnect session..." />;
  }

  const isLabour = user?.role === 'labour';
  const isCustomer = user?.role === 'customer';

  return (
    <NavigationContainer>
      <Stack.Navigator screenOptions={ROOT_SCREEN_OPTIONS}>

        {/* Authentication */}
        {!user && (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} options={{ headerShown: false }} />
            <Stack.Screen name="RoleSelect" component={RoleSelectScreen} options={{ headerShown: false }} />
            <Stack.Screen name="CustomerRegister" component={CustomerRegisterScreen} options={{ title: 'Customer Login' }} />
            <Stack.Screen name="LabourRegister" component={LabourRegisterScreen} options={{ title: 'Worker Registration' }} />
            <Stack.Screen name="OtpVerify" component={OtpVerifyScreen} options={{ title: 'Verify OTP' }} />
          </>
        )}

        {/* Customer Navigation */}
        {isCustomer && (
          <>
            <Stack.Screen name="CustomerTabs" component={CustomerTabs} options={{ headerShown: false }} />
            <Stack.Screen name="CategorySelect" component={CategorySelectScreen} options={{ title: 'Categories' }} />
            <Stack.Screen name="NearbyLabourers" component={NearbyLabourersScreen} options={{ title: 'Nearby Workers' }} />
            <Stack.Screen name="SearchFilter" component={SearchFilterScreen} options={{ title: 'Filters' }} />
            <Stack.Screen name="LabourProfile" component={LabourProfileScreen} options={{ title: 'Worker Profile' }} />
            <Stack.Screen name="BookingForm" component={BookingFormScreen} options={{ title: 'Book Worker' }} />
            <Stack.Screen name="BookingConfirmation" component={BookingConfirmationScreen} options={{ headerShown: false }} />
            <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} options={{ title: 'Booking Details' }} />
            <Stack.Screen name="ContactLabourer" component={ContactLabourerScreen} options={{ title: 'Contact Worker' }} />
            <Stack.Screen name="WorkCompletionStatus" component={WorkCompletionStatusScreen} options={{ title: 'Completion OTP' }} />
            <Stack.Screen name="RatingsReviews" component={RatingsReviewsScreen} options={{ title: 'Rate Worker' }} />
            <Stack.Screen name="HelpSupport" component={HelpSupportScreen} options={{ title: 'Help & Support' }} />
          </>
        )}

        {/* Labour Navigation */}
        {isLabour && (
          <>
            <Stack.Screen name="LabourTabs" component={LabourTabs} options={{ headerShown: false }} />
            <Stack.Screen name="LabourProfileSetup" component={LabourProfileSetupScreen} options={{ title: 'Profile Setup' }} />
            <Stack.Screen name="IdentityUpload" component={IdentityUploadScreen} options={{ title: 'ID Verification' }} />
            <Stack.Screen name="SkillSelection" component={SkillSelectionScreen} options={{ title: 'Select Skills' }} />
            <Stack.Screen name="RatesSetup" component={RatesSetupScreen} options={{ title: 'Set Rates' }} />
            <Stack.Screen name="LocationSetup" component={LocationSetupScreen} options={{ title: 'Location Setup' }} />
            <Stack.Screen name="AvailabilitySetup" component={AvailabilitySetupScreen} options={{ title: 'Availability' }} />
            <Stack.Screen name="VerificationPending" component={VerificationPendingScreen} options={{ title: 'Verification Pending' }} />
            <Stack.Screen name="LabourBookingDetails" component={LabourBookingDetailsScreen} options={{ title: 'Job Details' }} />
            <Stack.Screen name="CustomerContact" component={CustomerContactScreen} options={{ title: 'Customer Contact' }} />
            <Stack.Screen name="CompleteWorkOtp" component={CompleteWorkOtpScreen} options={{ title: 'Complete Work' }} />
            <Stack.Screen name="CommissionHistory" component={CommissionHistoryScreen} options={{ title: 'Commission History' }} />
          </>
        )}

        {/* Invalid Role */}
        {user && !isLabour && !isCustomer && (
          <Stack.Screen
            name="InvalidRole"
            component={InvalidRoleScreen}
            options={{ headerShown: false }}
          />
        )}

      </Stack.Navigator>
    </NavigationContainer>
  );
}

const invalidStyles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    textAlign: 'center',
    marginTop: 10,
    lineHeight: 21,
  },
  button: {
    marginTop: 24,
    backgroundColor: COLORS.primary,
    paddingHorizontal: 32,
    paddingVertical: 13,
    borderRadius: 12,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 15,
  },
});
