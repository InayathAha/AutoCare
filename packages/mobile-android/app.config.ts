import type { ExpoConfig } from "expo/config"

// Backend URL for this build. Set in .env.local for development, or by the
// build profile's "env" block in eas.json for EAS builds.
const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? ""

const config: ExpoConfig = {
  name: "AutoCare",
  slug: "autocare-mobile",
  scheme: "autocare",
  version: "1.0.0",
  orientation: "portrait",
  userInterfaceStyle: "light",
  android: {
    package: "com.autocare.mobile",
  },
  plugins: [
    "expo-router",
    "expo-status-bar",
    [
      "expo-build-properties",
      {
        android: {
          // Android blocks plain-HTTP traffic by default. Allow it only when the configured
          // backend is http:// (a local Spring Boot server); HTTPS builds keep the default.
          usesCleartextTraffic: !apiUrl.startsWith("https://"),
        },
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
  },
}

export default config
