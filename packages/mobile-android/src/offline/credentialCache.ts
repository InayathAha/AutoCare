import * as Crypto from "expo-crypto"
import * as SecureStore from "expo-secure-store"
import type { IAuthUser } from "@autocare/core-logic"

/**
 * Lets an employee sign in on this phone while the backend is unreachable.
 *
 * After every successful ONLINE sign-in we store, in SecureStore (encrypted with the
 * Android Keystore), the employee's profile plus a salted, repeatedly hashed copy of the
 * password. The password itself is never stored. Offline sign-in recomputes the hash and
 * compares. Only accounts that have signed in online on this phone can sign in offline.
 */
const ACCOUNTS_KEY = "autocare.offlineAccounts"
const ACTIVE_SESSION_KEY = "autocare.activeSession"
const HASH_ROUNDS = 1000

interface CachedAccount {
  user: IAuthUser
  salt: string
  hash: string
  rounds: number
}

type AccountMap = Record<string, CachedAccount>

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> {
  const bytes = new Uint8Array(hex.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16)
  return bytes
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("")
}

async function hashPassword(password: string, salt: string, rounds: number): Promise<string> {
  let digest: Uint8Array<ArrayBuffer> = hexToBytes(
    await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, `${salt}:${password}`),
  )
  for (let i = 1; i < rounds; i++) {
    digest = new Uint8Array(await Crypto.digest(Crypto.CryptoDigestAlgorithm.SHA256, digest))
  }
  return bytesToHex(digest)
}

function normalise(email: string): string {
  return email.trim().toLowerCase()
}

async function readAccounts(): Promise<AccountMap> {
  const raw = await SecureStore.getItemAsync(ACCOUNTS_KEY)
  return raw ? (JSON.parse(raw) as AccountMap) : {}
}

async function writeAccounts(accounts: AccountMap): Promise<void> {
  await SecureStore.setItemAsync(ACCOUNTS_KEY, JSON.stringify(accounts))
}

/** Call after a successful online sign-in, so this account can sign in offline later. */
export async function rememberCredentials(email: string, password: string, user: IAuthUser): Promise<void> {
  const salt = bytesToHex(Crypto.getRandomBytes(16))
  const hash = await hashPassword(password, salt, HASH_ROUNDS)
  const accounts = await readAccounts()
  accounts[normalise(email)] = { user, salt, hash, rounds: HASH_ROUNDS }
  await writeAccounts(accounts)
}

/** Call when the backend rejects a password, so an old password stops working offline. */
export async function forgetCredentials(email: string): Promise<void> {
  const accounts = await readAccounts()
  if (accounts[normalise(email)]) {
    delete accounts[normalise(email)]
    await writeAccounts(accounts)
  }
}

export type OfflineSignInResult =
  | { ok: true; user: IAuthUser }
  | { ok: false; reason: "unknown-account" | "wrong-password" }

/** Checks a password against the cached hash, without contacting the backend. */
export async function verifyOffline(email: string, password: string): Promise<OfflineSignInResult> {
  const account = (await readAccounts())[normalise(email)]
  if (!account) return { ok: false, reason: "unknown-account" }
  const hash = await hashPassword(password, account.salt, account.rounds)
  return hash === account.hash ? { ok: true, user: account.user } : { ok: false, reason: "wrong-password" }
}

/** The employee who is signed in on this phone (kept across app restarts until they sign out). */
export async function getActiveSession(): Promise<IAuthUser | null> {
  const raw = await SecureStore.getItemAsync(ACTIVE_SESSION_KEY)
  return raw ? (JSON.parse(raw) as IAuthUser) : null
}

export async function setActiveSession(user: IAuthUser | null): Promise<void> {
  if (user) await SecureStore.setItemAsync(ACTIVE_SESSION_KEY, JSON.stringify(user))
  else await SecureStore.deleteItemAsync(ACTIVE_SESSION_KEY)
}
