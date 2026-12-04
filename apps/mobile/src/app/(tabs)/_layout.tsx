import { Tabs } from 'expo-router'

import { SECTIONS, TabBar } from '@/components/tab-bar'

// The six sections (GLOSSARY) as tabs: Descubre, Artistas, Ciudades
// (ADR-0024), Cine, Favoritos, and Ajustes (ADR-0029). Registration is
// derived from SECTIONS in the custom bar (src/components/tab-bar) — one
// source of truth; labels, icons, and active-route matching live there too.

export default function TabsLayout() {
  return (
    <Tabs tabBar={() => <TabBar />} screenOptions={{ headerShown: false }}>
      {SECTIONS.map((section) => (
        <Tabs.Screen key={section.name} name={section.name} />
      ))}
    </Tabs>
  )
}
