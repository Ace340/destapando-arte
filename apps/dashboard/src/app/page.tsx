import { requireEditor } from '@/lib/access'
import { list } from '@/lib/artworks'
import { listArtists } from '@/lib/artists'
import { listCities } from '@/lib/cities'
import { isConfigured } from '@/lib/supabase-server'
import { IndexedBadge, RightsBadge, StatusBadge } from '@/components/badges'
import { SetupNotice } from '@/components/setup-notice'
import { ButtonLink } from '@/components/button-link'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

export const dynamic = 'force-dynamic'

// Glossary "readiness gates": the four Phase-3 triggers, dashboard-visible.
// Only the catalog gate has live data today — the rest say so honestly.
const PENDING_GATES: readonly { title: string; target: string }[] = [
  { title: 'Vectores', target: '100 % del corpus escaneable' },
  { title: 'Instalaciones', target: '≥ 500' },
  { title: 'Retención D7', target: '≥ 15 %' },
]

export default async function Home() {
  // ADR-0026: the gate answers before anything else, even Supabase setup.
  await requireEditor('/')
  if (!isConfigured()) return <SetupNotice />
  const [rows, artists, cities] = await Promise.all([list(), listArtists(), listCities()])

  const published = rows.filter((row) => row.story_status === 'published').length

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-12">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="text-2xl font-semibold">Catálogo</h1>
        <div className="flex flex-wrap items-center gap-3">
          <p className="text-sm text-muted-foreground">
            {published}/{rows.length} publicadas · puertas de Fase 3 (ADR-0012)
          </p>
          <ButtonLink size="sm" href="/nueva-obra">
            Nueva obra
          </ButtonLink>
        </div>
      </header>

      <section aria-label="Puertas de Fase 3" className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Catálogo publicado
            </CardTitle>
            <CardDescription>≥ 50 publicadas</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold tabular-nums">
              {published}
              <span className="text-base font-normal text-muted-foreground">/50</span>
            </p>
          </CardContent>
        </Card>
        {PENDING_GATES.map((gate) => (
          <Card key={gate.title} className="opacity-75">
            <CardHeader>
              <CardTitle className="text-sm font-medium text-muted-foreground">
                {gate.title}
              </CardTitle>
              <CardDescription>{gate.target}</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-semibold tabular-nums text-muted-foreground">—</p>
              <p className="mt-1 text-xs text-muted-foreground">sin datos aún</p>
            </CardContent>
          </Card>
        ))}
      </section>

      <Card className="mt-8 gap-0 py-0">
        <Table className="[&_th]:h-11 [&_th]:px-4 [&_td]:px-4 [&_td]:py-3">
          <TableHeader>
            <TableRow>
              <TableHead>Obra</TableHead>
              <TableHead>Artista</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Banderas</TableHead>
              <TableHead className="text-right">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                  El catálogo está vacío — ejecuta supabase/seed.sql.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-medium">
                    {row.title_es}
                    <span className="ml-2 text-xs text-muted-foreground">{row.year}</span>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {row.artists?.name ?? '—'}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={row.story_status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1.5">
                      <RightsBadge status={row.rights_status} />
                      {row.indexed ? <IndexedBadge /> : null}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <ButtonLink variant="link" size="sm" href={`/cuadro/${row.slug}`}>
                        editar
                      </ButtonLink>
                      {row.story_status === 'published' ? (
                        <ButtonLink
                          variant="link"
                          size="sm"
                          href={`/obra/${row.slug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ver ↗
                        </ButtonLink>
                      ) : null}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      <section aria-label="Artistas" className="mt-10">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Artistas</h2>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              gancho + biografía — la sección pública lista solo artistas con obras publicadas
              (ADR-0022)
            </p>
            <ButtonLink size="sm" href="/nuevo-artista">
              Nuevo artista
            </ButtonLink>
          </div>
        </header>
        <Card className="mt-4 gap-0 py-0">
          <Table className="[&_th]:h-11 [&_th]:px-4 [&_td]:px-4 [&_td]:py-3">
            <TableHeader>
              <TableRow>
                <TableHead>Artista</TableHead>
                <TableHead>Gancho</TableHead>
                <TableHead>Biografía</TableHead>
                <TableHead>Obras</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {artists.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="py-8 text-center text-muted-foreground">
                    No hay artistas — ejecuta supabase/seed.sql.
                  </TableCell>
                </TableRow>
              ) : (
                artists.map((artist) => {
                  const published = (artist.artworks ?? []).filter(
                    (obra) => obra.story_status === 'published',
                  ).length
                  return (
                    <TableRow key={artist.id}>
                      <TableCell className="font-medium">{artist.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {artist.why_special ? '✓' : '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {artist.bio ? '✓' : '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {published}/{artist.artworks?.length ?? 0}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-1">
                          <ButtonLink variant="link" size="sm" href={`/taller/${artist.slug}`}>
                            editar
                          </ButtonLink>
                          <ButtonLink
                            variant="link"
                            size="sm"
                            href={`/artista/${artist.slug}`}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            ver ↗
                          </ButtonLink>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        </Card>
      </section>

      <section aria-label="Ciudades" className="mt-10">
        <header className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-semibold">Ciudades</h2>
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm text-muted-foreground">
              la capa de ciudad — creadas a mano, crear es publicar (ADR-0024)
            </p>
            <ButtonLink size="sm" href="/ciudades">
              Nueva ciudad
            </ButtonLink>
          </div>
        </header>
        <Card className="mt-4 gap-0 py-0">
          <Table className="[&_th]:h-11 [&_th]:px-4 [&_td]:px-4 [&_td]:py-3">
            <TableHeader>
              <TableRow>
                <TableHead>Ciudad</TableHead>
                <TableHead>Lugares</TableHead>
                <TableHead>Obras aquí</TableHead>
                <TableHead className="text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {cities.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="py-8 text-center text-muted-foreground">
                    No hay ciudades — crea la primera en Ciudades.
                  </TableCell>
                </TableRow>
              ) : (
                cities.map((city) => (
                  <TableRow key={city.id}>
                    <TableCell className="font-medium">{city.name}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {city.places.length}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {city.publishedObras}
                    </TableCell>
                    <TableCell className="text-right">
                      <ButtonLink variant="link" size="sm" href={`/ciudades/${city.slug}`}>
                        editar
                      </ButtonLink>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </Card>
      </section>
    </main>
  )
}
