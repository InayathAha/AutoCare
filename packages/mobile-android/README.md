# AutoCare Android app (Expo + Expo Router)

Native Android client for the AutoCare Spring Boot backend. It works **offline**: tasks are kept
on the phone and changes sync when the backend is reachable (see "Offline mode" below). All API calls, DTO types,
access-level rules and session logic come from `@autocare/core-logic`, the same package
the Windows desktop app uses, so nothing is duplicated here.

## 1. How this project was created

This package is part of the npm-workspaces monorepo (see the root `package.json`). It was set up with:

```bash
cd packages
npx create-expo-app@latest mobile-android --template blank-typescript --no-install
cd mobile-android
# add "@autocare/core-logic": "*" to dependencies, add the folder to the root "workspaces", then from the repo root:
npm install
# Expo Router and native dependencies (expo install picks SDK-compatible versions)
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar expo-dev-client expo-build-properties
```

`package.json` has `"main": "expo-router/entry"`, and routes live in `src/app/`.

For a brand-new standalone project (outside this repo) the equivalent is `npx create-expo-app@latest`. The default template already includes Expo Router.

**Monorepo notes**
- No `metro.config.js` is needed: Expo (SDK 52+) configures Metro for workspaces automatically.
- Only one React may exist in the repo. The root `package.json` pins it with `"overrides"` to the version Expo
  requires (currently `19.3.0`), and the desktop app uses the same version. When upgrading the Expo SDK, update all three together.
  Check with `npm why react-native` / `npm ls react`.

## 2. Folder structure

```
mobile-android/
├── app.config.ts        Expo config (package id, scheme, plugins). Allows HTTP only when the API URL is http://
├── eas.json             EAS build profiles: development / preview (APK) / production (AAB)
├── .env.example         Template for EXPO_PUBLIC_API_URL
└── src/
    ├── app/             ROUTES ONLY (Expo Router). Thin files that render a screen
    │   ├── _layout.tsx  configureApi(), SessionProvider, auth guard (Stack.Protected)
    │   ├── login.tsx
    │   └── (app)/       Screens that need a signed-in employee
    │       ├── _layout.tsx
    │       └── index.tsx  -> TaskListScreen
    ├── screens/         UI screens (View, Text, TextInput, TouchableOpacity, FlatList)
    ├── components/      Reusable UI pieces (TaskCard)
    ├── hooks/           Screen data/state (useTasks), no JSX
    ├── offline/         SQLite store, offline sign-in cache, SyncProvider (background sync)
    ├── session/         SessionProvider: signed-in employee + signIn/signOut (online or offline)
    ├── config/env.ts    Reads EXPO_PUBLIC_API_URL
    └── theme/           Colours

../core-logic/           SHARED with desktop: types, API client + endpoints, access levels, session helpers
```

The rule: **screens never call `fetch`**. They use hooks, and hooks read the offline store through
`SyncProvider`. The shared `OfflineSync` engine in `@autocare/core-logic` talks to Spring Boot. A new screen usually means one hook, one screen and one route file.

## 3. Sample screen

`src/screens/TaskListScreen.tsx` signs in through the same `/api/v1/auth` session as the desktop app,
loads `GET /api/v1/tasks`, and shows the tasks in a `FlatList`. It has a search `TextInput`, status filter chips,
pull-to-refresh, and Start/Complete buttons (`POST /tasks/{id}/start|complete`). Fetching and filtering live in
`src/hooks/useTasks.ts`.

Mechanics and managers can both use it. The backend still enforces the access levels, so a mechanic gets the
reduced staff permissions.

## Offline mode

The Spring Boot backend and MySQL can't run on Android, so the phone works offline-first and syncs:

| | How it works |
|---|---|
| Data on the phone | `src/offline/sqliteStore.ts` keeps a SQLite copy of all service tasks, refreshed on every successful sync |
| Changes offline | Start/Complete are checked against the task state machine (PENDING -> IN_PROGRESS -> COMPLETED), applied to the local copy straight away and added to an **outbox** |
| Sync | `OfflineSync` (in `@autocare/core-logic`) sends the outbox in order, then downloads the latest tasks. Runs on sign-in, on reconnect, when the app returns to the foreground, after each change and every 30 s. Tap the status bar to sync now |
| Backend is the authority | Every queued change is validated again by the Java domain. If the task is already in the requested state (reply lost, or another device did it), the change counts as done. Otherwise it is moved to a **"Not synced"** list with the backend's reason, and the local copy is corrected |
| Signing in offline | After each online sign-in, a salted, repeatedly hashed copy of the password (never the password itself) is stored in SecureStore (Android Keystore). Offline sign-in checks against it, so it only works for accounts that have signed in on this phone while online. A password change on the server takes effect offline after the next online sign-in |
| Staying signed in | The app reopens straight into the last session without a network call. Unsynced changes stay queued across sign-outs and are only ever sent under the session of the employee who made them |
| Expired server session | Changes stay queued and the status bar asks you to sign out and sign in again while online |

The sync engine and the state machine have unit tests in `packages/core-logic` (`npm test -w @autocare/core-logic`).

**Limits.** Only the Task Board works offline today (start and complete tasks). To add another offline action
(for example diagnostics or labour), add a variant to `OfflineCommand` in `core-logic/src/offline/commands.ts`.
Queued changes get the backend's timestamp when they sync, not the time they were made on the phone.
Task data is stored unencrypted inside the app's private storage.

## 4. Environment variables (`EXPO_PUBLIC_`)

Only variables prefixed `EXPO_PUBLIC_` reach the app. They are inlined at bundle time and are readable inside the APK,
so **never put secrets in them**. They must be read as `process.env.EXPO_PUBLIC_API_URL` (dot notation), which is
done once in `src/config/env.ts`.

| Where you run | Value of `EXPO_PUBLIC_API_URL` |
|---|---|
| Android emulator, backend on this PC | `http://10.0.2.2:8080/api/v1` (the emulator's alias for the PC's `localhost`) |
| Physical phone on the same Wi-Fi | `http://<PC LAN IP from ipconfig>:8080/api/v1`, and allow port 8080 through Windows Firewall |
| Production | `https://<your-domain>/api/v1` |

**Local development:** `cp .env.example .env.local` and edit it. `.env*.local` is git-ignored.
Expo loads, highest priority first: `.env.development.local`, `.env.local`, `.env.development`, `.env` (for `expo start`),
and the `.production` equivalents for production exports. Restart with `npx expo start --clear` after changing them.

**EAS builds:** each profile in `eas.json` sets its own `EXPO_PUBLIC_API_URL` in its `env` block. Replace the
placeholder LAN IP (`preview`) and domain (`production`) with your real ones.

Android blocks plain `http://` by default. `app.config.ts` turns on `usesCleartextTraffic` automatically when the
URL is `http://` and leaves it off for `https://`, so production builds stay HTTPS-only.

The backend needs no CORS change for the app, because CORS applies only to browsers.

## 5. Running and building

```bash
# From the repo root
npm install
npm run mobile:start          # Metro dev server (scan the QR code with a development build)
npm run typecheck:mobile

# EAS (one-time setup)
npm install --global eas-cli
eas login
cd packages/mobile-android
eas build:configure           # links the project to your Expo account (eas.json already exists)

# Builds (run inside packages/mobile-android)
npm run build:dev             # eas build --profile development --platform android  -> dev-client APK for daily development
npm run build:apk             # eas build --profile preview --platform android      -> installable APK for testers
npm run build:prod            # eas build --profile production --platform android   -> AAB for Google Play
```

Install the APK from the link EAS prints, or download it and run `adb install <file>.apk`.
To build on your own machine instead of the EAS cloud (needs Android SDK + JDK), add `--local` to any `eas build` command.
