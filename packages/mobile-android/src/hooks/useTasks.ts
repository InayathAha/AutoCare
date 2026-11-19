import { useCallback, useMemo, useState } from "react"
import { errorMessage, nextTaskStatus, type ITask, type TaskStatus } from "@autocare/core-logic"
import { useSync } from "@/offline/SyncProvider"

export type TaskFilter = "ALL" | TaskStatus

/**
 * Service tasks for the Task Board, read from the phone's offline copy (SQLite), so the
 * screen works with no connection. Start/Complete are applied locally straight away and
 * queued for the backend by the SyncProvider. Keeps filtering and actions out of the UI.
 */
export function useTasks() {
  const { tasks, loadingLocal, connection, perform, syncNow } = useSync()
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [filter, setFilter] = useState<TaskFilter>("ALL")
  const [refreshing, setRefreshing] = useState(false)
  const [busyTaskId, setBusyTaskId] = useState<string | null>(null)

  /** Moves a task one step along PENDING -> IN_PROGRESS -> COMPLETED. Works offline. */
  const advance = useCallback(
    async (task: ITask) => {
      const next = nextTaskStatus(task.status)
      if (!next) return
      setBusyTaskId(task.taskId)
      try {
        await perform({ type: next === "IN_PROGRESS" ? "TASK_START" : "TASK_COMPLETE", taskId: task.taskId })
        setError("")
      } catch (err) {
        setError(errorMessage(err))
      } finally {
        setBusyTaskId(null)
      }
    },
    [perform],
  )

  /** Pull-to-refresh: send queued changes and download the latest tasks (if online). */
  const refresh = useCallback(async () => {
    setRefreshing(true)
    try {
      await syncNow()
    } finally {
      setRefreshing(false)
    }
  }, [syncNow])

  const visibleTasks = useMemo(() => {
    const query = search.trim().toLowerCase()
    return tasks
      .filter((t) => {
        if (filter !== "ALL" && t.status !== filter) return false
        if (!query) return true
        return (
          t.description.toLowerCase().includes(query) ||
          t.assignedMechanicName?.toLowerCase().includes(query) ||
          t.taskId.toLowerCase().includes(query)
        )
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  }, [tasks, search, filter])

  return {
    tasks: visibleTasks,
    totalCount: tasks.length,
    // Nothing on the phone yet and the first download is still running.
    loading: loadingLocal || (tasks.length === 0 && (connection === "never-synced" || connection === "syncing")),
    refreshing,
    error,
    search,
    setSearch,
    filter,
    setFilter,
    busyTaskId,
    refresh,
    advance,
  }
}
