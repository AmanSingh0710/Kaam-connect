import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/constants';
import LabourDashboardScreen from '../screens/labour/LabourDashboardScreen';
import BookingRequestsScreen from '../screens/labour/BookingRequestsScreen';
import ActiveWorkScreen from '../screens/labour/ActiveWorkScreen';
import EarningsDashboardScreen from '../screens/labour/EarningsDashboardScreen';
import LabourSettingsScreen from '../screens/labour/LabourSettingsScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Dashboard: ['speedometer-outline', 'speedometer'],
  Requests: ['notifications-outline', 'notifications'],
  ActiveWork: ['hammer-outline', 'hammer'],
  Earnings: ['wallet-outline', 'wallet'],
  Settings: ['settings-outline', 'settings'],
};

export default function LabourTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        headerStyle: { backgroundColor: COLORS.surface },
        headerTintColor: COLORS.text,
        headerTitleStyle: { fontSize: 18, fontWeight: '700' },
        headerShadowVisible: false,
        tabBarIcon: ({ focused, color, size }) => {
          const [outlineIcon, filledIcon] = TAB_ICONS[route.name] || ['ellipse-outline', 'ellipse'];
          return <Ionicons name={focused ? filledIcon : outlineIcon} size={size} color={color} />;
        },
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.muted,
        tabBarStyle: {
          backgroundColor: COLORS.surface,
          borderTopColor: COLORS.border,
          borderTopWidth: 1,
          paddingTop: 7,
          paddingBottom: 6,
          elevation: 10,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarHideOnKeyboard: true,
        tabBarItemStyle: { paddingVertical: 2 },
      })}
    >
      <Tab.Screen
        name="Dashboard"
        component={LabourDashboardScreen}
        options={{ title: 'Worker Home', tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Requests"
        component={BookingRequestsScreen}
        options={{ title: 'Booking Requests', tabBarLabel: 'Requests' }}
      />
      <Tab.Screen
        name="ActiveWork"
        component={ActiveWorkScreen}
        options={{ title: 'Active Jobs', tabBarLabel: 'Jobs' }}
      />
      <Tab.Screen
        name="Earnings"
        component={EarningsDashboardScreen}
        options={{ title: 'My Earnings', tabBarLabel: 'Earnings' }}
      />
      <Tab.Screen
        name="Settings"
        component={LabourSettingsScreen}
        options={{ title: 'Settings', tabBarLabel: 'Settings' }}
      />
    </Tab.Navigator>
  );
}