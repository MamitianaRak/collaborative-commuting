import 'react-native-gesture-handler';
import 'react-native-url-polyfill/auto';
import 'react-native-get-random-values';
import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StripeProvider } from '@stripe/stripe-react-native';
import { AuthProvider } from './src/features/auth';
import { RootNavigator } from './src/navigation';
import { MessagesPeerProvider } from './src/features/messages/context/MessagesPeerContext';

export default function App() {
  return (
    <StripeProvider publishableKey={process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || ''}>
      <SafeAreaProvider>
        <AuthProvider>
          <MessagesPeerProvider>
            <RootNavigator />
          </MessagesPeerProvider>
          <StatusBar style="auto" />
        </AuthProvider>
      </SafeAreaProvider>
    </StripeProvider>
  );
}
