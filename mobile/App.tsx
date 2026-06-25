import 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';
import 'react-native-get-random-values';
import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StripeProvider } from '@stripe/stripe-react-native';
import Constants from 'expo-constants';
import { AuthProvider } from './src/features/auth';
import { RootNavigator } from './src/navigation';
import { MessagesPeerProvider, useMessagesPeer } from './src/features/messages/context/MessagesPeerContext';
import { RideArrivalModal } from './src/features/messages/components/RideArrivalModal';

// Rendered inside MessagesPeerProvider so it can read context
function AppOverlays() {
  const { arrivalRideId, confirmArrival, dismissArrival } = useMessagesPeer();
  const [loading, setLoading] = useState(false);

  const handleConfirm = async () => {
    if (!arrivalRideId) return;
    setLoading(true);
    try {
      await confirmArrival(arrivalRideId);
    } finally {
      setLoading(false);
    }
  };

  return (
    <RideArrivalModal
      visible={arrivalRideId !== null}
      onConfirm={handleConfirm}
      onDismiss={dismissArrival}
      loading={loading}
    />
  );
}

export default function App() {
  return (
    <StripeProvider publishableKey={Constants.expoConfig?.extra?.stripePublishableKey || process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''}>
      <SafeAreaProvider>
        <AuthProvider>
          <MessagesPeerProvider>
            <RootNavigator />
            <AppOverlays />
          </MessagesPeerProvider>
          <StatusBar style="auto" />
        </AuthProvider>
      </SafeAreaProvider>
    </StripeProvider>
  );
}
