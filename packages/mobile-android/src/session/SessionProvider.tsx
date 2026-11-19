import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react"
import {
  authApi,
  canManage,
  isUnauthenticated,
  isUnreachable,
  signIn as onlineSignIn,
  type IAuthUser,
} from "@autocare/core-logic"
import {
  forgetCredentials,
  getActiveSession,
  rememberCredentials,
  setActiveSession,
  verifyOffline,
} from "@/offline/credentialCache"

type SessionStatus = "checking" | "signed-in" | "signed-out"

interface SessionValue {
  status: SessionStatus
  user: IAuthUser | null
  /** True for administrators (MANAGER). Mechanics get the reduced staff access level. */
  isManager: boolean
  /** True when the last sign-in was checked against the cached password because the server was unreachable. */
  signedInOffline: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const SessionContext = createContext<SessionValue | null>(null)

/**
 * Who is signed in on this phone. Offline-first: the app opens straight into the last
 * signed-in employee's session from SecureStore, with no network call. Sign-in tries the
 * backend first and falls back to the cached credentials only when it cannot be reached.
 * Unsynced changes stay queued across sign-outs and are sent the next time that employee
 * syncs.
 */
export function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SessionStatus>("checking")
  const [user, setUser] = useState<IAuthUser | null>(null)
  const [signedInOffline, setSignedInOffline] = useState(false)

  useEffect(() => {
    let active = true
    getActiveSession()
      .catch(() => null)
      .then((cached) => {
        if (!active) return
        setUser(cached)
        setStatus(cached ? "signed-in" : "signed-out")
      })
    return () => {
      active = false
    }
  }, [])

  const signIn = useCallback(async (rawEmail: string, password: string) => {
    const email = rawEmail.trim()
    let signedIn: IAuthUser
    let offline = false
    try {
      signedIn = await onlineSignIn(email, password)
      // Hashing takes a moment; it only matters for a later offline sign-in, so don't wait for it.
      void rememberCredentials(email, password, signedIn).catch(() => undefined)
    } catch (error) {
      if (isUnauthenticated(error)) {
        await forgetCredentials(email).catch(() => undefined)
        throw error
      }
      if (!isUnreachable(error)) throw error
      const result = await verifyOffline(email, password)
      if (!result.ok) {
        throw new Error(
          result.reason === "wrong-password"
            ? "Invalid email or password."
            : "Can't reach the AutoCare server. Offline sign-in only works for accounts that have signed in on this phone while online.",
        )
      }
      signedIn = result.user
      offline = true
    }
    await setActiveSession(signedIn)
    setSignedInOffline(offline)
    setUser(signedIn)
    setStatus("signed-in")
  }, [])

  const signOut = useCallback(async () => {
    try {
      await authApi.csrf() // the app may have been reopened from the cache, without a CSRF token yet
      await authApi.logout()
    } catch {
      // Offline: the server session simply expires on its own.
    }
    await setActiveSession(null).catch(() => undefined)
    setUser(null)
    setSignedInOffline(false)
    setStatus("signed-out")
  }, [])

  const value = useMemo<SessionValue>(
    () => ({ status, user, isManager: canManage(user), signedInOffline, signIn, signOut }),
    [status, user, signedInOffline, signIn, signOut],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext)
  if (!value) throw new Error("useSession must be used inside <SessionProvider>")
  return value
}
