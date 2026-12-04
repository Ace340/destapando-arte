import { GlassView, isGlassEffectAPIAvailable, isLiquidGlassAvailable } from 'expo-glass-effect'
import { Platform, StyleSheet, View } from 'react-native'

import { useTheme } from '@/lib/theme'

// The one liquid-glass home for static glass surfaces (tab bar, Ajustes
// cards): iOS 26+ gets a real glass sheet, every other platform a themed
// fill — optionally with the tab bar's top hairline. Overlay only: the
// container, its border and its layout stay with the caller. (The story
// header animates glassEffectStyle 'regular'↔'none' and fades its
// fallback — it keeps its own Animated site.)
//
// Short-circuit before the native checks so the functions are never called
// on platforms where the module is absent (the tab-bar pattern).
const GLASS_OK =
  Platform.OS === 'ios' && isLiquidGlassAvailable() && isGlassEffectAPIAvailable()

interface GlassLayerProps {
  /** Themed fill behind the content when liquid glass is unavailable. */
  fallback: 'card' | 'surface'
  /** Hairline top rule (the tab bar's edge line). */
  hairline?: boolean
}

export function GlassLayer({ fallback, hairline = false }: GlassLayerProps) {
  const theme = useTheme()
  if (GLASS_OK) {
    return <GlassView style={StyleSheet.absoluteFill} glassEffectStyle="regular" />
  }
  return (
    <View
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: fallback === 'surface' ? theme.surface : theme.card },
        hairline && {
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: theme.border,
        },
      ]}
    />
  )
}
