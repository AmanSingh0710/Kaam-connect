
import React from 'react';
import AccountProfileScreen from '../common/AccountProfileScreen';

export default function CustomerProfileScreen({ navigation }) {
  return (
    <AccountProfileScreen
      navigation={navigation}
      role="customer"
    />
  );
}
