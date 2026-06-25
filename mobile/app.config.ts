import * as dotenv from "dotenv";
import * as path from "path";

const envFile = process.env.APP_ENV === "production" || process.env.APP_ENV === "preview"
  ? ".env.production"
  : ".env";

dotenv.config({ path: path.resolve(__dirname, envFile) });
import { ExpoConfig, ConfigContext } from "expo/config";

const IS_PROD = process.env.APP_ENV === "production" || process.env.APP_ENV === "preview";

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: "CovoitHub",
  slug: "covoithub",
  version: "1.0.0",
  orientation: "portrait",
  scheme: "covoithub",
  icon: "./assets/icon.png",
  userInterfaceStyle: "light",
  newArchEnabled: true,
  splash: {
    image: "./assets/splash-icon.png",
    resizeMode: "contain",
    backgroundColor: "#ffffff",
  },
  plugins: [
    ["expo-dev-client", { launchMode: "most-recent" }],
    [
      "@stripe/stripe-react-native",
      {
        merchantIdentifier: "merchant.com.anonymous.covoithub",
        enableGooglePay: true,
      },
    ],
    "expo-notifications",
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: "com.anonymous.covoithub",
  },
  android: {
    package: "com.anonymous.covoithub",
    adaptiveIcon: {
      foregroundImage: "./assets/adaptive-icon.png",
      backgroundColor: "#ffffff",
    },
    edgeToEdgeEnabled: true,
    permissions: ["RECORD_AUDIO", "MODIFY_AUDIO_SETTINGS"],
  },
  web: {
    favicon: "./assets/favicon.png",
  },
  extra: {
    apiUrl: process.env.API_BASE_URL || (IS_PROD ? "https://covoithub-backend.onrender.com/api" : "http://localhost:5000/api"),
    apiTimeout: Number(process.env.API_TIMEOUT) || 10000,
    peerHost: process.env.PEER_HOST || (IS_PROD ? "covoithub-backend.onrender.com" : "localhost"),
    peerPort: Number(process.env.PEER_PORT) || (IS_PROD ? 443 : 5000),
    peerSecure: IS_PROD,
    stripePublishableKey: process.env.EXPO_PUBLIC_STRIPE_PUBLISHABLE_KEY || "pk_test_51Tbb3qLx0njSygzY0La9hQ667eph22t1YkilFbUuTB1GvDjZuCnI97d5IM4Zo1xEViIuWJV2vrdUL2QxTrr7eD0g00OvbGDjHq",
    eas: {
      projectId: "ede78895-e66a-49eb-af30-10706dc25318",
    },
  },
});
