import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../utils/constants';
import CustomerHomeScreen from '../screens/customer/CustomerHomeScreen';
import CategorySelectScreen from '../screens/customer/CategorySelectScreen';
import MyBookingsScreen from '../screens/customer/MyBookingsScreen';
import CustomerProfileScreen from '../screens/customer/CustomerProfileScreen';

const Tab = createBottomTabNavigator();

const TAB_ICONS = {
  Home: ['home-outline', 'home'],
  Categories: ['grid-outline', 'grid'],
  MyBookings: ['calendar-outline', 'calendar'],
  Profile: ['person-outline', 'person'],
};

export default function CustomerTabs() {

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
        name="Home"
        component={CustomerHomeScreen}
        options={{ title: 'KaamConnect', tabBarLabel: 'Home' }}
      />
      <Tab.Screen
        name="Categories"
        component={CategorySelectScreen}
        options={{ title: 'Categories', tabBarLabel: 'Categories' }}
      />
      <Tab.Screen
        name="MyBookings"
        component={MyBookingsScreen}
        options={{ title: 'My Bookings', tabBarLabel: 'Bookings' }}
      />
      <Tab.Screen
        name="Profile"
        component={CustomerProfileScreen}
        options={{ title: 'My Profile', tabBarLabel: 'Profile' }}
      />
    </Tab.Navigator>
  );
}