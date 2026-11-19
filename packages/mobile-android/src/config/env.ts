/**
 * Backend URL for this build. Expo inlines EXPO_PUBLIC_ variables at bundle time, but only
 * when they are read as `process.env.EXPO_PUBLIC_NAME` (dot notation) inside this app.
 * Code in node_modules is not inlined, which is why @autocare/core-logic receives the
 * URL through configureApi() instead of reading the variable itself.
 *
 * The fallback 10.0.2.2 is how the Android emulator reaches localhost on the host PC.
 */
export const API_BASE_URL: string =
  process.env.EXPO_PUBLIC_API_URL ?? "http://10.0.2.2:8080/api/v1"
