import { ActivityIndicator, StyleSheet, Text, TouchableOpacity, View } from "react-native"
import type { ITask, TaskStatus } from "@autocare/core-logic"
import { colors } from "@/theme/colors"

const statusColor: Record<TaskStatus, string> = {
  PENDING: colors.secondary,
  IN_PROGRESS: colors.warning,
  COMPLETED: colors.success,
}

interface Props {
  task: ITask
  busy: boolean
  onAdvance: (task: ITask) => void
}

/** One service task in the list, with the next allowed status action. */
export function TaskCard({ task, busy, onAdvance }: Props) {
  const action = task.status === "PENDING" ? "Start work" : task.status === "IN_PROGRESS" ? "Complete" : null

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>
          {task.description}
        </Text>
        <View style={[styles.badge, { backgroundColor: statusColor[task.status] }]}>
          <Text style={styles.badgeText}>{task.status.replace("_", " ")}</Text>
        </View>
      </View>
      <Text style={styles.meta}>
        Task #{task.taskId.slice(0, 8)} · {task.assignedMechanicName}
      </Text>
      <View style={styles.numbers}>
        <Text style={styles.number}>Parts: {task.usedParts?.length ?? 0}</Text>
        <Text style={styles.number}>Labour: {task.billableHours ?? 0}h</Text>
        <Text style={styles.number}>Total: ${task.totalTaskCost?.toFixed(2) ?? "0.00"}</Text>
      </View>
      {action ? (
        <TouchableOpacity
          style={[styles.button, busy && styles.buttonDisabled]}
          onPress={() => onAdvance(task)}
          disabled={busy}
          accessibilityRole="button"
        >
          {busy ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{action}</Text>}
        </TouchableOpacity>
      ) : (
        <Text style={styles.locked}>Completed · locked</Text>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.separator,
  },
  header: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  title: { flex: 1, fontSize: 16, fontWeight: "600", color: colors.text },
  badge: { borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  meta: { marginTop: 6, color: colors.secondary, fontSize: 13 },
  numbers: { flexDirection: "row", gap: 14, marginTop: 10 },
  number: { fontSize: 13, color: colors.text },
  button: {
    marginTop: 14,
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 11,
    alignItems: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#fff", fontWeight: "600", fontSize: 15 },
  locked: { marginTop: 14, color: colors.secondary, fontSize: 13 },
})
