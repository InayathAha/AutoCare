/**
 * Desktop/web-specific backend URL resolution. Kept out of @autocare/core-logic
 * because it relies on Vite env variables and the browser `window`.
 */
export function resolveApiBaseUrl(): string {
  // 1. Runtime service binding injected by Vercel (process.env.API_URL)
  if (typeof process !== "undefined" && process.env?.API_URL) {
    const bound = process.env.API_URL.replace(/\/+$/, "")
    return `${bound}/api/v1`
  }
  // 2. Build-time or deployment environment variable
  if (import.meta.env?.VITE_API_BASE_URL) {
    return import.meta.env.VITE_API_BASE_URL
  }
  // 3. Tauri desktop shell (origin is http://tauri.localhost): there is no /api rewrite, call the backend directly
  if (typeof window !== "undefined" && "__TAURI_INTERNALS__" in window) {
    return "http://localhost:8080/api/v1"
  }
  // 4. Browser environment on Vercel deployment: use relative path to route through Vercel /api rewrite
  if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
    return "/api/v1"
  }
  // 5. Local development default
  const localHost = typeof window !== "undefined" && window.location.hostname === "127.0.0.1" ? "127.0.0.1" : "localhost"
  return `http://${localHost}:8080/api/v1`
}
