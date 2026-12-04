import * as WebBrowser from 'expo-web-browser'
import { Pressable, StyleSheet, Text } from 'react-native'

import { useTheme } from '@/lib/theme'
import { SITE_URL } from '@/lib/site-url'

// ADR-0017's footer link, mirrored from web /obra. The privacy page lives on
// the dashboard domain (ADR-0011) — SITE_URL (lib/site-url) points there. No
// env, no footer: we don't guess at a URL we don't control.

export function PrivacyFooter() {
  const theme = useTheme()
  if (!SITE_URL) return null
  return (
    <Pressable
      style={styles.footer}
      onPress={() => void WebBrowser.openBrowserAsync(`${SITE_URL}/privacidad`)}
    >
      {({ pressed }) => (
        <Text style={[styles.link, { color: theme.faint }, pressed && styles.pressed]}>Privacidad</Text>
      )}
    </Pressable>
  )
}

const styles = StyleSheet.create({
  footer: {
    marginTop: 40,
    alignItems: 'center',
  },
  link: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    textDecorationLine: 'underline',
  },
  pressed: {
    opacity: 0.6,
  },
})
