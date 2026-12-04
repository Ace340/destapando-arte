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

// ADR-0029: Ajustes are device-local chrome (AsyncStorage, the Favorito
// stance — no account), persisted immediately on every set. Tema maps onto
// Appearance.setColorScheme — session-only in RN 0.88 (SDK 58), so the
// override is re-issued on every cold start post-hydration and on every set;
// 'auto' is the SDK 58 replacement for the deprecated 'unspecified'. The
// override flows app-wide through useColorScheme(), so lib/theme stays
// untouched. The text scale applies to the obra reading surface only —
// callers pass `escalaValor` down; fixed chrome never receives it.

export type TemaMode = 'sistema' | 'claro' | 'oscuro'
export type TextScale = 'normal' | 'grande' | 'muy-grande'

// Multiplier per step, applied to reading-body font metrics only (ADR-0029).
export const ESCALA_VALOR: Record<TextScale, number> = {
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
      } catch {
        // Absent/corrupt storage keeps the defaults — never a crash path.
      }
    })()
    return () => {
      active = false
    }
  }, [])

  // Setters apply state, persist device-local immediately (best-effort:
  // in-memory state stays authoritative if disk write fails).
  const setTema = useCallback((value: TemaMode) => {
    touched.current.tema = true
    setTemaState(value)
    void AsyncStorage.setItem(STORAGE_KEYS.tema, value).catch(() => {
      // Best-effort persistence; the override still applies for this session.
    })
  }, [])

  const setEscala = useCallback((value: TextScale) => {
    touched.current.escala = true
    setEscalaState(value)
    void AsyncStorage.setItem(STORAGE_KEYS.texto, value).catch(() => {
      // Best-effort persistence (see setTema).
    })
  }, [])

  const setNotif = useCallback((value: boolean) => {
    touched.current.notif = true
    setNotifState(value)
    void AsyncStorage.setItem(STORAGE_KEYS.notificaciones, value ? 'true' : 'false').catch(() => {
      // Best-effort persistence (see setTema).
    })
  }, [])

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
