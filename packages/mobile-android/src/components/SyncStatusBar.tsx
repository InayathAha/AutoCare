import { StyleSheet, Text, TouchableOpacity, View } from "react-native"
import { describeCommand } from "@autocare/core-logic"
import { useSync } from "@/offline/SyncProvider"
import { colors } from "@/theme/colors"

function time(iso: string | null): string {
  if (!iso) return "never"
  const date = new Date(iso)
  return `${date.toLocaleDateString()} ${date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`
}

/**
 * Shows whether the phone is online, how many changes are waiting to sync, and any
 * changes the backend refused (with the reason), which the user can dismiss.
 */
export function SyncStatusBar() {
  const { connection, syncError, pendingCount, rejected, lastSyncedAt, syncNow, dismissRejected } = useSync()

  const waiting = pendingCount > 0 ? ` · ${plural(pendingCount, "change")} waiting to sync` : ""
  let tone: string = colors.success
  let message: string
  switch (connection) {
    case "synced":
      message = pendingCount > 0 ? `Online${waiting}` : `All changes synced · ${time(lastSyncedAt)}`
      break
    case "syncing":
      tone = colors.primary
      message = "Syncing…"
      break
    case "offline":
      tone = colors.warning
      message = `Offline · working from this phone (last synced ${time(lastSyncedAt)})${waiting}`
      break
    case "unauthenticated":
      tone = colors.danger
      message = `Server session expired. Sign out and sign in again while online to sync${waiting || "."}`
      break
    case "error":
      tone = colors.danger
      message = `Sync failed: ${syncError}${waiting}`
      break
    default:
      tone = colors.secondary
      message = `Connecting…${waiting}`
  }

  return (
    <View>
      <TouchableOpacity
        style={[styles.bar, { borderLeftColor: tone }]}
        onPress={() => void syncNow()}
        accessibilityRole="button"
        accessibilityHint="Tries to sync now"
      >
        <Text style={styles.text}>{message}</Text>
        {connection !== "syncing" && <Text style={styles.action}>Sync</Text>}
      </TouchableOpacity>

      {rejected.map((item) => (
        <View key={item.id} style={[styles.bar, styles.rejected]}>
          <Text style={styles.text}>
            Not synced: {describeCommand(item.command)} #{item.command.taskId.slice(0, 8)}. {item.reason}
          </Text>
          <TouchableOpacity onPress={() => void dismissRejected(item.id)} accessibilityRole="button">
            <Text style={styles.action}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 8,
    padding: 10,
    borderRadius: 10,
    backgroundColor: colors.surface,
    borderLeftWidth: 4,
  },
  rejected: { borderLeftColor: colors.danger },
  text: { flex: 1, fontSize: 13, color: colors.text },
  action: { color: colors.primary, fontWeight: "600", fontSize: 13 },
})
