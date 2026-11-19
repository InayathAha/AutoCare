import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { AppState } from "react-native"
import NetInfo from "@react-native-community/netinfo"
import { OfflineSync, type ITask, type OfflineCommand, type RejectedCommand, type SyncResult } from "@autocare/core-logic"
import { useSession } from "@/session/SessionProvider"
import { SqliteOfflineStore } from "./sqliteStore"

/** How often to retry while the app is open (also retried on reconnect and when the app comes to the front). */
const SYNC_INTERVAL_MS = 30_000

export type ConnectionState = SyncResult["state"] | "syncing" | "never-synced"

interface SyncValue {
  /** The device's copy of the tasks (works offline). */
  tasks: ITask[]
  /** True until the local copy has been read from SQLite for the first time. */
  loadingLocal: boolean
  connection: ConnectionState
  /** Message from the last failed sync, when connection is "error". */
  syncError: string
  pendingCount: number
  rejected: RejectedCommand[]
  lastSyncedAt: string | null
  /** Makes a change locally and queues it; works with no connection. */
  perform: (command: OfflineCommand) => Promise<void>
  syncNow: () => Promise<void>
  dismissRejected: (id: number) => Promise<void>
}

const SyncContext = createContext<SyncValue | null>(null)

// One engine per app: it serialises local writes, so there must not be two.
const engine = new OfflineSync(new SqliteOfflineStore())

/**
 * Connects the shared OfflineSync engine to the app: keeps the screen's task list in sync
 * with SQLite and syncs automatically on sign-in, on reconnect, when the app returns to
 * the foreground, after each change, and every 30 seconds.
 */
export function SyncProvider({ children }: { children: ReactNode }) {
  const { user } = useSession()
  const employeeId = user?.employeeId ?? null

  const [tasks, setTasks] = useState<ITask[]>([])
  const [loadingLocal, setLoadingLocal] = useState(true)
  const [connection, setConnection] = useState<ConnectionState>("never-synced")
  const [syncError, setSyncError] = useState("")
  const [pendingCount, setPendingCount] = useState(0)
  const [rejected, setRejected] = useState<RejectedCommand[]>([])
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null)
  const mounted = useRef(true)

  const reloadLocal = useCallback(async () => {
    if (!employeeId) return
    const [localTasks, pending, rejectedList, last] = await Promise.all([
      engine.getTasks(),
      engine.pendingCount(employeeId),
      engine.rejectedCommands(employeeId),
      engine.getLastSyncedAt(),
    ])
    if (!mounted.current) return
    setTasks(localTasks)
    setPendingCount(pending)
    setRejected(rejectedList)
    setLastSyncedAt(last)
    setLoadingLocal(false)
  }, [employeeId])

  const syncNow = useCallback(async () => {
    if (!employeeId) return
    setConnection("syncing")
    const result = await engine.sync(employeeId)
    if (!mounted.current) return
    setConnection(result.state)
    setSyncError(result.state === "error" ? result.message : "")
    await reloadLocal()
  }, [employeeId, reloadLocal])

  const perform = useCallback(
    async (command: OfflineCommand) => {
      if (!employeeId) return
      await engine.perform(employeeId, command)
      await reloadLocal()
      void syncNow() // send it straight away if the backend is reachable
    },
    [employeeId, reloadLocal, syncNow],
  )

  const dismissRejected = useCallback(
    async (id: number) => {
      await engine.dismissRejected(id)
      await reloadLocal()
    },
    [reloadLocal],
  )

  useEffect(() => {
    mounted.current = true
    void reloadLocal().then(() => syncNow())

    const interval = setInterval(() => void syncNow(), SYNC_INTERVAL_MS)
    const appState = AppState.addEventListener("change", (state) => {
      if (state === "active") void syncNow()
    })
    let wasConnected: boolean | null = null
    const unsubscribeNet = NetInfo.addEventListener((state) => {
      const connected = state.isConnected === true
      if (connected && wasConnected === false) void syncNow()
      wasConnected = connected
    })

    return () => {
      mounted.current = false
      clearInterval(interval)
      appState.remove()
      unsubscribeNet()
    }
  }, [reloadLocal, syncNow])

  const value = useMemo<SyncValue>(
    () => ({
      tasks,
      loadingLocal,
      connection,
      syncError,
      pendingCount,
      rejected,
      lastSyncedAt,
      perform,
      syncNow,
      dismissRejected,
    }),
    [tasks, loadingLocal, connection, syncError, pendingCount, rejected, lastSyncedAt, perform, syncNow, dismissRejected],
  )

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>
}

export function useSync(): SyncValue {
  const value = useContext(SyncContext)
  if (!value) throw new Error("useSync must be used inside <SyncProvider>")
  return value
}
