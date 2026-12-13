import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Appearance } from 'react-native'

import { syncRegistration } from '@/lib/notifications'

// ADR-0029: Ajustes are device-local chrome (AsyncStorage, the Favorito
// stance — no account), persisted immediately on every set. Tema maps onto
// Appearance.setColorScheme — session-only in RN 0.88 (SDK 58), so the
// override is re-issued on every cold start post-hydration and on every set;
// 'auto' is the SDK 58 replacement for the deprecated 'unspecified'. The
// override flows app-wide through useColorScheme(), so lib/theme stays
// untouched. The text scale applies to the obra reading surface only —
// callers pass `escalaValor` down; fixed chrome never receives it.
// ADR-0030: the Notificaciones (preferencia) choice is ALSO synced to the
// server row (push_registrations) — the one preference with a server-side
// authority — once hydration resolves and on every toggle change.

export type TemaMode = 'sistema' | 'claro' | 'oscuro'
export type TextScale = 'normal' | 'grande' | 'muy-grande'

// Multiplier per step, applied to reading-body font metrics only (ADR-0029).
const ESCALA_VALOR: Record<TextScale, number> = {
  normal: 1,
  grande: 1.15,
  'muy-grande': 1.3,
}

// All Ajustes preferences share one AsyncStorage namespace.
const STORAGE_KEYS = {
  tema: 'ajustes.tema',
  texto: 'ajustes.texto',
  notificaciones: 'ajustes.notificaciones',
} as const

const TEMAS: readonly TemaMode[] = ['sistema', 'claro', 'oscuro']
const ESCALAS: readonly TextScale[] = ['normal', 'grande', 'muy-grande']

// Tema → native color-scheme argument ("Sistema" follows the OS).
function schemeForTema(tema: TemaMode): 'auto' | 'light' | 'dark' {
  if (tema === 'claro') return 'light'
  if (tema === 'oscuro') return 'dark'
  return 'auto'
}

function isTema(stored: string | null): stored is TemaMode {
  return stored !== null && (TEMAS as readonly string[]).includes(stored)
}

function isEscala(stored: string | null): stored is TextScale {
  return stored !== null && (ESCALAS as readonly string[]).includes(stored)
}

// One persistence shape for every pref: best-effort write — a failed disk
// write never crashes the setter, the in-memory value stays authoritative.
function persist(key: string, value: string) {
  void AsyncStorage.setItem(key, value).catch(() => {
    // Best-effort persistence; the value still applies for this session.
  })
}

interface AjustesValue {
  tema: TemaMode
  setTema: (tema: TemaMode) => void
  escala: TextScale
  setEscala: (escala: TextScale) => void
  /** Current reading-body multiplier (1 / 1.15 / 1.3). */
  escalaValor: number
  notif: boolean
  setNotif: (notif: boolean) => void
}

const AjustesContext = createContext<AjustesValue | null>(null)

export function AjustesProvider({ children }: { children: ReactNode }) {
  // Defaults per ADR-0029: sistema / normal / notifications ON.
  const [tema, setTemaState] = useState<TemaMode>('sistema')
  const [escala, setEscalaState] = useState<TextScale>('normal')
  const [notif, setNotifState] = useState(true)

  // Gate for the ADR-0030 sync: the registration effect must never act on the
  // pre-hydration default — a stored 'false' must not race a server row or
  // trigger an OS permission prompt against the user's off choice.
  const [hydrated, setHydrated] = useState(false)

  // Marks preferences the user changed before hydration resolved, so a
  // late-arriving stored read can never overwrite the newer choice.
  const touched = useRef({ tema: false, escala: false, notif: false })

  // The single Appearance.setColorScheme call site. Idempotent — applying an
  // unchanged value is a no-op — so re-running on hydration and on every set
  // is intentional (session-only override, must be re-issued per cold start).
  useEffect(() => {
    Appearance.setColorScheme(schemeForTema(tema))
  }, [tema])

  // Hydration: read persisted values once at launch (persisted immediately on
  // every set — reads only happen here).
  useEffect(() => {
    let active = true
    void (async () => {
      try {
        const [storedTema, storedEscala, storedNotif] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.tema),
          AsyncStorage.getItem(STORAGE_KEYS.texto),
          AsyncStorage.getItem(STORAGE_KEYS.notificaciones),
        ])
        if (!active) return
        if (!touched.current.tema && isTema(storedTema)) setTemaState(storedTema)
        if (!touched.current.escala && isEscala(storedEscala)) setEscalaState(storedEscala)
        if (!touched.current.notif && storedNotif !== null) setNotifState(storedNotif === 'true')
        if (active) setHydrated(true)
      } catch {
        // Absent/corrupt storage keeps the defaults — never a crash path;
        // hydration still completes so the ADR-0030 sync runs on defaults.
        if (active) setHydrated(true)
      }
    })()
    return () => {
      active = false
    }
  }, [])

  // Setters apply state and mark the pref as user-touched; persist() writes
  // device-local (best-effort — see persist).
  const setTema = useCallback((value: TemaMode) => {
    touched.current.tema = true
    setTemaState(value)
    persist(STORAGE_KEYS.tema, value)
  }, [])

  const setEscala = useCallback((value: TextScale) => {
    touched.current.escala = true
    setEscalaState(value)
    persist(STORAGE_KEYS.texto, value)
  }, [])

  const setNotif = useCallback((value: boolean) => {
    touched.current.notif = true
    setNotifState(value)
    persist(STORAGE_KEYS.notificaciones, value ? 'true' : 'false')
  }, [])

  // ADR-0030: the one registration call site — after hydration (device-local
  // truth known) and on every toggle change. Best-effort end to end: Expo Go,
  // a missing dashboard URL, a denied prompt, or a failed POST all skip
  // honestly inside syncRegistration, never crashing the app.
  useEffect(() => {
    if (!hydrated) return
    void syncRegistration(notif)
  }, [hydrated, notif])

  const value = useMemo<AjustesValue>(
    () => ({
      tema,
      setTema,
      escala,
      setEscala,
      escalaValor: ESCALA_VALOR[escala],
      notif,
      setNotif,
    }),
    [tema, setTema, escala, setEscala, notif, setNotif],
  )

  return <AjustesContext.Provider value={value}>{children}</AjustesContext.Provider>
}

export function useAjustes(): AjustesValue {
  const value = useContext(AjustesContext)
  if (!value) throw new Error('useAjustes must be used inside AjustesProvider')
  return value
}
