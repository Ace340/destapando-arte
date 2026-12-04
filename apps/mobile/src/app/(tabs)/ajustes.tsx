import * as Haptics from 'expo-haptics'
import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState, type ReactNode } from 'react'
import { Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native'
import Reanimated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated'

import { SectionScreen } from '@/components/section-screen'
import { useAjustes, type TextScale, type TemaMode } from '@/lib/ajustes'
import { useTheme } from '@/lib/theme'
import { SITE_URL } from '@/lib/site-url'

// Ajustes (ADR-0029): exactly four rows at v1 — Tema, Tamaño de texto,
// Notificaciones, Privacidad — persisted device-local (lib/ajustes), no
// account. Plain themed Views, no UI kit (ADR-0020); all copy Spanish
// (ADR-0009). The freshness pass stays in-house (ADR-0020's first-party
// model): liquid-glass cards on iOS 26 — expo-glass-effect, the TabBar
// pattern (themed fallback elsewhere) — plus haptic ticks (expo-haptics)
// and spring press states (reanimated).

// Short-circuit before the native checks so the functions are never called
// on platforms where the module is absent (tab-bar's pattern).
const GLASS_OK =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()

// Subtle press feedback: the pill dips, a spring carries it back.
const SPRING = { damping: 20, stiffness: 300 }
const PRESSED_SCALE = 0.97

interface TrioOption<T extends string> {
  value: T
  label: string
}

const TEMA_OPTIONS: TrioOption<TemaMode>[] = [
  { value: 'sistema', label: 'Sistema' },
  { value: 'claro', label: 'Claro' },
  { value: 'oscuro', label: 'Oscuro' },
]

const ESCALA_OPTIONS: TrioOption<TextScale>[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'grande', label: 'Grande' },
  { value: 'muy-grande', label: 'Muy grande' },
]

// One group label in the reading-surface headline voice (Fraunces 600).
function GroupLabel({ children }: { children: ReactNode }) {
  const theme = useTheme()
  return <Text style={[styles.groupLabel, { color: theme.text }]}>{children}</Text>
}

// One pill: dip on touch, spring back; a haptic tick only when the value
// actually changes (a second tap on the selected pill stays silent). The
// spring is driven from useEffect on the local pressed state — the mutation
// site the house uses (story-header) — never inside a React event handler
// (react-hooks/immutability).
function OptionPill<T extends string>({
  option,
  selected,
  onSelect,
}: {
  option: TrioOption<T>
  selected: boolean
  onSelect: (value: T) => void
}) {
  const theme = useTheme()
  const [down, setDown] = useState(false)
  const scale = useSharedValue(1)

  useEffect(() => {
    scale.value = withSpring(down ? PRESSED_SCALE : 1, SPRING)
  }, [down, scale])

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }))
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={styles.pillPress}
      onPress={() => {
        if (!selected) {
          void Haptics.selectionAsync()
          onSelect(option.value)
        }
      }}
      onPressIn={() => setDown(true)}
      onPressOut={() => setDown(false)}
    >
      <Reanimated.View
        style={[
          styles.option,
          animatedStyle,
          {
            backgroundColor: selected ? theme.accentFallback : theme.card,
            borderColor: theme.border,
          },
        ]}
      >
        <Text
          style={[styles.optionLabel, { color: selected ? theme.card : theme.muted }]}
        >
          {option.label}
        </Text>
      </Reanimated.View>
    </Pressable>
  )
}

// Three equal segmented options; selected state is the accent color with an
// inverted label — color-only active styling as house style does elsewhere.
function OptionTrio<T extends string>({
  options,
  value,
  onChange,
}: {
  options: TrioOption<T>[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <View style={styles.trio}>
      {options.map((option) => (
        <OptionPill
          key={option.value}
          option={option}
          selected={option.value === value}
          onSelect={onChange}
        />
      ))}
    </View>
  )
}

export default function Ajustes() {
  const { tema, setTema, escala, setEscala, notif, setNotif } = useAjustes()
  const theme = useTheme()

  // Privacidad row: spring dip + light impact on the open. Spring driven from
  // useEffect (the house mutation site — story-header), not the event handler.
  const [rowDown, setRowDown] = useState(false)
  const rowScale = useSharedValue(1)

  useEffect(() => {
    rowScale.value = withSpring(rowDown ? PRESSED_SCALE : 1, SPRING)
  }, [rowDown, rowScale])

  const rowAnimated = useAnimatedStyle(() => ({
    transform: [{ scale: rowScale.value }],
  }))

  // ADR-0017 / ADR-0029: the served /privacidad page, system browser. The row
  // hides entirely when EXPO_PUBLIC_SITE_URL is absent (lib/site-url) — never
  // guess a URL we don't control.
  const openPrivacidad = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
    if (SITE_URL) void WebBrowser.openBrowserAsync(`${SITE_URL}/privacidad`)
  }

  return (
    <SectionScreen subtitle="Ajustes">
      <ScrollView contentContainerStyle={styles.content}>
        <GroupLabel>Tema</GroupLabel>
        <OptionTrio options={TEMA_OPTIONS} value={tema} onChange={setTema} />

        <GroupLabel>Tamaño de texto</GroupLabel>
        <OptionTrio options={ESCALA_OPTIONS} value={escala} onChange={setEscala} />

        {/* Honest per ADR-0029 — the toggle stores its choice device-local;
            push registration ships with the push increment. FLAG: Patrick's
            pen may reword the sub-line. */}
        <View
          style={[
            styles.card,
            !GLASS_OK && { backgroundColor: theme.card },
            { borderColor: theme.border },
          ]}
        >
          {GLASS_OK ? (
            <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" />
          ) : null}
          <View style={styles.cardRow}>
            <View style={styles.cardText}>
              <Text style={[styles.rowLabel, { color: theme.text }]}>Notificaciones</Text>
              <Text style={[styles.rowHint, { color: theme.faint }]}>
                Se usarán cuando las notificaciones lleguen a la app.
              </Text>
            </View>
            <Switch
              accessibilityLabel="Notificaciones"
              value={notif}
              onValueChange={(next) => {
                void Haptics.selectionAsync()
                setNotif(next)
              }}
              trackColor={{ false: theme.border, true: theme.accentFallback }}
              ios_backgroundColor={theme.border}
            />
          </View>
        </View>

        {SITE_URL ? (
          <Pressable
            accessibilityRole="button"
            onPress={openPrivacidad}
            style={({ pressed }) => [styles.rowPress, pressed && styles.pressed]}
            onPressIn={() => setRowDown(true)}
            onPressOut={() => setRowDown(false)}
          >
            <Reanimated.View
              style={[
                styles.card,
                styles.rowPadding,
                rowAnimated,
                !GLASS_OK && { backgroundColor: theme.card },
                { borderColor: theme.border },
              ]}
            >
              {GLASS_OK ? (
                <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" />
              ) : null}
              <Text style={[styles.rowLabel, { color: theme.link }]}>
                Política de privacidad
              </Text>
            </Reanimated.View>
          </Pressable>
        ) : null}
      </ScrollView>
    </SectionScreen>
  )
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 48,
  },
  groupLabel: {
    marginTop: 28,
    marginBottom: 12,
    fontFamily: 'Fraunces_600SemiBold',
    fontSize: 20,
  },
  trio: {
    flexDirection: 'row',
    gap: 8,
  },
  pillPress: {
    flex: 1,
  },
  option: {
    borderWidth: 1,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  optionLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 14,
  },
  card: {
    marginTop: 20,
    borderWidth: 1,
    borderRadius: 10,
    overflow: 'hidden',
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
  },
  rowPadding: {
    paddingVertical: 12,
    paddingHorizontal: 14,
  },
  rowPress: {
    // Touch target over the animated card; the card itself carries the look.
  },
  cardText: {
    flex: 1,
    gap: 4,
  },
  rowLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
  },
  rowHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
  },
  pressed: {
    opacity: 0.7,
  },
})
