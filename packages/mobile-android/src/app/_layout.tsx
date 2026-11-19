import { ActivityIndicator, View } from "react-native"
import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { configureApi } from "@autocare/core-logic"
import { API_BASE_URL } from "@/config/env"
import { SessionProvider, useSession } from "@/session/SessionProvider"
import { colors } from "@/theme/colors"

// Point the shared API client at this build's Spring Boot backend before any request runs.
// The timeout makes an unreachable server fail fast, so the app switches to offline mode.
configureApi({ baseUrl: API_BASE_URL, timeoutMs: 8000 })

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <RootNavigator />
    </SessionProvider>
  )
}

/** Routes are guarded by session: signed-in staff see (app), everyone else sees /login. */
function RootNavigator() {
  const { status } = useSession()

  if (status === "checking") {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  const signedIn = status === "signed-in"
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(app)" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>
    </Stack>
  )
}
