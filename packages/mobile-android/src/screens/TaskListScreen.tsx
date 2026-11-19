import {
  ActivityIndicator,
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native"
import { SafeAreaView } from "react-native-safe-area-context"
import { roleLabel } from "@autocare/core-logic"
import { SyncStatusBar } from "@/components/SyncStatusBar"
import { TaskCard } from "@/components/TaskCard"
import { useTasks, type TaskFilter } from "@/hooks/useTasks"
import { useSync } from "@/offline/SyncProvider"
import { useSession } from "@/session/SessionProvider"
import { colors } from "@/theme/colors"

const FILTERS: { value: TaskFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "IN_PROGRESS", label: "In progress" },
  { value: "COMPLETED", label: "Done" },
]

/**
 * Task Board: shows service tasks in a FlatList with search, status filter, pull-to-refresh
 * and start/complete actions. Works offline: tasks come from the phone's copy and changes
 * are queued until the Spring Boot backend is reachable (see SyncStatusBar).
 * Data loading lives in useTasks(); this file is UI only.
 */
export function TaskListScreen() {
  const { user, signOut } = useSession()
  const {
    tasks,
    totalCount,
    loading,
    refreshing,
    error,
    search,
    setSearch,
    filter,
    setFilter,
    busyTaskId,
    refresh,
    advance,
  } = useTasks()
  const { lastSyncedAt, pendingCount } = useSync()

  const confirmSignOut = () => {
    if (pendingCount === 0) {
      void signOut()
      return
    }
    Alert.alert(
      "Unsynced changes",
      `${pendingCount} change(s) haven't reached the server yet. They stay on this phone and are sent the next time you sign in and sync.`,
      [
        { text: "Stay signed in", style: "cancel" },
        { text: "Sign out", style: "destructive", onPress: () => void signOut() },
      ],
    )
  }

  return (
    <SafeAreaView style={styles.screen} edges={["top", "left", "right"]}>
      <View style={styles.header}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Task Board</Text>
          {user && (
            <Text style={styles.subtitle}>
              {user.name} · {roleLabel(user)}
            </Text>
          )}
        </View>
        <TouchableOpacity onPress={confirmSignOut} accessibilityRole="button">
          <Text style={styles.link}>Sign out</Text>
        </TouchableOpacity>
      </View>

      <SyncStatusBar />

      <TextInput
        style={styles.search}
        placeholder="Search description, mechanic or task ID"
        placeholderTextColor={colors.secondary}
        value={search}
        onChangeText={setSearch}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <TouchableOpacity
            key={f.value}
            style={[styles.chip, filter === f.value && styles.chipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.chipText, filter === f.value && styles.chipTextActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {error ? <Text style={styles.error}>{error}</Text> : null}

      {loading ? (
        <ActivityIndicator style={{ marginTop: 40 }} size="large" color={colors.primary} />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(task) => task.taskId}
          renderItem={({ item }) => <TaskCard task={item} busy={busyTaskId === item.taskId} onAdvance={advance} />}
          refreshing={refreshing}
          onRefresh={refresh}
          contentContainerStyle={{ paddingTop: 4, paddingBottom: 32 }}
          ListEmptyComponent={
            <Text style={styles.empty}>
              {totalCount > 0
                ? "No tasks match your search."
                : lastSyncedAt
                  ? "No service tasks yet."
                  : "No tasks on this phone yet. Connect to the AutoCare server once to download them."}
            </Text>
          }
        />
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 12 },
  title: { fontSize: 28, fontWeight: "700", color: colors.text },
  subtitle: { color: colors.secondary, marginTop: 2 },
  link: { color: colors.primary, fontSize: 15, fontWeight: "600" },
  search: {
    marginHorizontal: 16,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: colors.text,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.separator,
  },
  filters: { flexDirection: "row", gap: 8, paddingHorizontal: 16, paddingVertical: 12 },
  chip: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: colors.separator },
  chipActive: { backgroundColor: colors.primary },
  chipText: { color: colors.text, fontSize: 13 },
  chipTextActive: { color: "#fff", fontWeight: "600" },
  error: { color: colors.danger, marginHorizontal: 16, marginBottom: 8 },
  empty: { textAlign: "center", color: colors.secondary, marginTop: 40 },
})
