import { Stack } from "expo-router"
import { SyncProvider } from "@/offline/SyncProvider"

/**
 * Screens only signed-in staff can reach (see the guard in src/app/_layout.tsx).
 * SyncProvider gives them the offline task store and background sync.
 */
export default function SignedInLayout() {
  return (
    <SyncProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </SyncProvider>
  )
}
