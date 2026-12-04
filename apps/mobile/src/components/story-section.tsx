import * as WebBrowser from 'expo-web-browser'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { useTheme } from '@/lib/theme'

// Reading-surface primitives shared by the Historia sections and their cards
// (extracted from the route so src/app/ holds only screens — AGENTS.md).

// Body metrics — the base the text scale (ADR-0029) multiplies. Only the
// obra reading surface passes `escala`; artista/ciudad/lugar-row and the
// fixed chrome keep the base size.
const BODY_FONT_SIZE = 16
const BODY_LINE_HEIGHT = 26

export function BodyText({
  children,
  escala = 1,
}: {
  children: React.ReactNode
  escala?: number
}) {
  const theme = useTheme()
  return (
    <Text
      style={[
        styles.body,
        { color: theme.body },
        escala !== 1
          ? {
              fontSize: Math.round(BODY_FONT_SIZE * escala),
              lineHeight: Math.round(BODY_LINE_HEIGHT * escala),
            }
          : null,
      ]}
    >
      {children}
    </Text>
  )
}

export function StorySection({ title, children }: { title: string; children: React.ReactNode }) {
  const theme = useTheme()
  return (
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: theme.text }]}>{title}</Text>
      <View style={styles.sectionBody}>{children}</View>
    </View>
  )
}

export function SourceLink({ url, label }: { url: string; label: string }) {
  const theme = useTheme()
  return (
    <Pressable onPress={() => void WebBrowser.openBrowserAsync(url)}>
      {({ pressed }) => (
        <Text style={[styles.sourceLink, { color: theme.link }, pressed && styles.pressed]}>{label}</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  section: {
    marginTop: 32,
    gap: 10,
  },
  sectionTitle: {
    fontFamily: 'Fraunces_600SemiBold',
    fontSize: 20,
  },
  sectionBody: {
    gap: 14,
  },
  body: {
    fontFamily: 'Inter_400Regular',
    fontSize: BODY_FONT_SIZE,
    lineHeight: BODY_LINE_HEIGHT,
  },
  sourceLink: {
    fontFamily: 'Inter_500Medium',
    fontSize: 13,
    textDecorationLine: 'underline',
    alignSelf: 'flex-start',
  },
  pressed: {
    opacity: 0.6,
  },
})
