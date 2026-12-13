import AsyncStorage from '@react-native-async-storage/async-storage'
import { isRunningInExpoGo } from 'expo'
// Named imports (the house zero-eslint-disable rule): AndroidImportance is an
// enum re-exported through an `export *` chain, which the import/namespace
// resolver can't see through — named bindings read clean and lint clean.
import {
  AndroidImportance,
  getExpoPushTokenAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  setNotificationChannelAsync,
} from 'expo-notifications'
import { Platform } from 'react-native'

import { SITE_URL } from '@/lib/site-url'

// ADR-0030: the registration half of the push increment — syncs the
// device-local Notificaciones (preferencia) into the server row
// (dashboard /api/notificaciones, an anonymous upsert). Best-effort in every
// direction: no dashboard URL, Expo Go, a denied prompt, or a failed POST
// never crash the app; each skip is an honest no-op (the sender honors the
// row it writes — the Ajustes sub-line names its two streams).
//
// SDK 58 verified facts encoded here (versioned docs, Nov 2026):
// - Push THROWS in Expo Go on Android (SDK 53+) — gated by
//   isRunningInExpoGo() from 'expo', the API expo-notifications itself uses.
// - Android 13+: the OS permission prompt only appears once at least one
//   notification channel exists, so the channel is created before every
//   permission request.
// - The Expo token is stable per device and never expires; caching it
//   device-local lets later toggle changes sync without re-fetching.

const TOKEN_KEY = 'push.token'
const CHANNEL_ID = 'general'

export type RegistrationResult =
  | 'registered' // token fetched fresh and the row now says on
  | 'synced' // an existing token's preference row was updated
  | 'skipped' // no dashboard URL, Expo Go, or nothing to do for the state
  | 'denied' // OS permission not granted (ADR-0001 stance: skipped, honest)
  | 'failed' // a real error best-efforted away

// One notification channel for the app; Android-only call.
async function ensureChannel(): Promise<void> {
  if (Platform.OS !== 'android') return
  await setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Destapando el Arte',
    importance: AndroidImportance.DEFAULT,
  })
}

// Prompt flow per the SDK 58 docs: read → (ask only if the OS still
// allows asking) → confirm granted.
async function granted(): Promise<boolean> {
  const current = await getPermissionsAsync()
  if (current.granted) return true
  if (!current.canAskAgain) return false
  const requested = await requestPermissionsAsync()
  return requested.granted
}

// The one registration call site for the whole app: the Ajustes provider
// effect (startup + every toggle change). Enables on `notif: true` —
// permission, channel, token, POST `true` — and syncs `false` for an
// already-registered token without touching permissions.
export async function syncRegistration(notif: boolean): Promise<RegistrationResult> {
  // Absent env means no URL to register against (lib/site-url: callers hide
  // instead of guessing — ADR-0014).
  if (!SITE_URL) return 'skipped'
  // Expo Go cannot push (it throws) — skip before touching any token API.
  if (isRunningInExpoGo()) return 'skipped'

  let token: string | null = null
  try {
    token = await AsyncStorage.getItem(TOKEN_KEY)
    if (!token && notif) {
      if (!(await granted())) return 'denied'
      await ensureChannel()
      const pushToken = await getExpoPushTokenAsync()
      token = pushToken.data
      await AsyncStorage.setItem(TOKEN_KEY, token)
    }
  } catch {
    return 'failed'
  }
  if (!token) return 'skipped'

  try {
    const response = await fetch(`${SITE_URL}/api/notificaciones`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ push_token: token, notificaciones: notif }),
    })
    if (!response.ok) return 'failed'
    return notif ? 'registered' : 'synced'
  } catch {
    return 'failed'
  }
}
