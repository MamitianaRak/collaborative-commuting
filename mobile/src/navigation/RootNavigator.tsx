import React from "react";
import { NavigationContainer } from "@react-navigation/native";
import type { LinkingOptions } from "@react-navigation/native";
import { createStackNavigator } from "@react-navigation/stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Home,
  Search,
  PlusCircle,
  User,
  MessageCircle,
} from "lucide-react-native";
import { useAuth, LoginScreen, RegisterScreen } from "../features/auth";
import { ForgotPasswordScreen } from "../features/auth/screens/ForgotPasswordScreen";
import { ResetPasswordScreen } from "../features/auth/screens/ResetPasswordScreen";
import { VerifyEmailScreen } from "../features/auth/screens/VerifyEmailScreen";
import { HomeScreen } from "../features/home/screens/HomeScreen";
import {
  CreateRideScreen,
  MyRidesScreen,
  MyReservationsScreen,
  ReservationDetailsScreen,
  RideDetailsScreen,
  SearchRidesScreen,
  SuggestionsScreen,
} from "../features/rides";
import { ProfileScreen } from "../features/users/screens/ProfileScreen";
import { EditProfileScreen } from "../features/users/screens/EditProfileScreen";
import { ImmediateRideScreen } from "../features/rides/screens/ImmediateRideScreen";
import { NearbyRequestsScreen } from "../features/rides/screens/NearbyRequestsScreen";
import { ChatListScreen } from "../features/messages";
import { ChatScreen } from "../features/messages/screens/ChatScreen";
import { Loading } from "../shared/components";
import { colors } from "../shared/theme";

export type RootStackParamList = {
  Login: undefined;
  Register: undefined;
  ForgotPassword: undefined;
  ResetPassword: { resetToken?: string };
  VerifyEmail: { token: string };
  EditProfile: undefined;
  MainTabs: undefined;
  Suggestions: undefined;
  Chat: { peerId: string; peerName?: string; rideId: string };
  RideDetails: { rideId: string };
  MyRides: undefined;
  MyReservations: undefined;
  ReservationDetails: { bookingId: string };
  ImmediateRide: undefined;
  NearbyRequests: undefined;
};

export type MainTabParamList = {
  Home: undefined;
  Search: undefined;
  CreateRide: undefined;
  Messages: undefined;
  Profile: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<MainTabParamList>();

const MainTabs: React.FC = () => {
  const insets = useSafeAreaInsets();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary[600],
        tabBarInactiveTintColor: colors.gray[400],
        tabBarStyle: {
          paddingBottom: insets.bottom > 0 ? insets.bottom : 8,
          paddingTop: 8,
          height: 60 + (insets.bottom > 0 ? insets.bottom : 0),
          borderTopColor: colors.gray[200],
        },
        tabBarLabelStyle: {
          fontSize: 12,
        },
      }}
    >
      <Tab.Screen
        name="Home"
        component={HomeScreen}
        options={{
          tabBarLabel: "Accueil",
          tabBarIcon: ({ color, size }) => <Home size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="Search"
        component={SearchRidesScreen}
        options={{
          tabBarLabel: "Rechercher",
          tabBarIcon: ({ color, size }) => <Search size={size} color={color} />,
        }}
      />
      <Tab.Screen
        name="CreateRide"
        component={CreateRideScreen}
        options={{
          tabBarLabel: "Proposer",
          tabBarIcon: ({ color, size }) => (
            <PlusCircle size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Messages"
        component={ChatListScreen}
        options={{
          tabBarLabel: "Messages",
          tabBarIcon: ({ color, size }) => (
            <MessageCircle size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileScreen}
        options={{
          tabBarLabel: "Profil",
          tabBarTestID: "tab-profile",
          tabBarIcon: ({ color, size }) => <User size={size} color={color} />,
        }}
      />
    </Tab.Navigator>
  );
};

const linking: LinkingOptions<RootStackParamList> = {
  prefixes: ["covoithub://", "exp://"],
  config: {
    screens: {
      VerifyEmail: "verify-email",
      Login: "login",
      Register: "register",
      ForgotPassword: "forgot-password",
      ResetPassword: "reset-password",
      Suggestions: "suggestions",
    },
  },
};

export const RootNavigator: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <Loading message="Chargement..." />;
  }

  return (
    <NavigationContainer linking={linking}>
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!isAuthenticated ? (
          <>
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen name="Register" component={RegisterScreen} />
            <Stack.Screen
              name="ForgotPassword"
              component={ForgotPasswordScreen}
            />
            <Stack.Screen
              name="ResetPassword"
              component={ResetPasswordScreen}
            />
            <Stack.Screen
              name="VerifyEmail"
              component={VerifyEmailScreen}
            />
          </>
        ) : (
          <>
            <Stack.Screen name="MainTabs" component={MainTabs} />
            <Stack.Screen
              name="Suggestions"
              component={SuggestionsScreen}
              options={{
                headerShown: true,
                title: "Suggestions",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen name="Chat" component={ChatScreen} />
            <Stack.Screen
              name="RideDetails"
              component={RideDetailsScreen}
              options={{
                headerShown: true,
                title: "Trajet",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="MyRides"
              component={MyRidesScreen}
              options={{
                headerShown: true,
                title: "Mes trajets",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="MyReservations"
              component={MyReservationsScreen}
              options={{
                headerShown: true,
                title: "Mes réservations",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="ReservationDetails"
              component={ReservationDetailsScreen}
              options={{
                headerShown: true,
                title: "Détail réservation",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="EditProfile"
              component={EditProfileScreen}
              options={{
                headerShown: true,
                title: "Modifier mon profil",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="ImmediateRide"
              component={ImmediateRideScreen}
              options={{
                headerShown: true,
                title: "Trajet immédiat",
                headerBackTitle: "Retour",
              }}
            />
            <Stack.Screen
              name="NearbyRequests"
              component={NearbyRequestsScreen}
              options={{
                headerShown: true,
                title: "Demandes à proximité",
                headerBackTitle: "Retour",
              }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
