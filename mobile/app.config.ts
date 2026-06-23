import "dotenv/config";
import { ExpoConfig, ConfigContext } from "expo/config";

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
    apiUrl:
      process.env.API_BASE_URL ||
      process.env.API_URL ||
      "http://localhost:5000/api",
    apiTimeout: Number(process.env.API_TIMEOUT) || 10000,
    peerHost: process.env.PEER_HOST || "localhost",
    peerPort: Number(process.env.PEER_PORT) || 5000,
    eas: {
      projectId: "f0737c32-81cc-41b2-9744-393a5b726da2",
    },
  },
});
