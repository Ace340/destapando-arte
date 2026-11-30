import { requireEditor } from '@/lib/access'
import { listArtists } from '@/lib/artists'
import { createArtwork } from '@/lib/actions'
import { isConfigured } from '@/lib/supabase-server'
import { SetupNotice } from '@/components/setup-notice'
import { ButtonLink } from '@/components/button-link'
import { ToastForm } from '@/components/editor/toast-form'
import { NativeSelect } from '@/components/native-select'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export const dynamic = 'force-dynamic'

const caption = 'text-xs font-medium uppercase tracking-wide text-muted-foreground'

// The obra's creation page (the Catálogo section's «Nueva obra»). Recognition
// core only — the story beats, images and verification gates live in the
// /cuadro editor the save lands on. Native <select> per ADR-0021: a
// server-action form field must survive progressive enhancement.
export default async function Page() {
  // ADR-0026: the gate answers before anything else, even Supabase setup.
  await requireEditor('/nueva-obra')
  if (!isConfigured()) return <SetupNotice />
  const artists = await listArtists()

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-6 py-12">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <ButtonLink variant="link" size="sm" href="/">
            ← catálogo
          </ButtonLink>
        </div>
        <h1 className="text-2xl font-semibold">Nueva obra</h1>
        <p className="text-muted-foreground">
          Nace en «created» (ADR-0005): título y artista abren la fila — la
          historia se destapa después, en su editor.
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">La obra — título, artista y año</CardTitle>
          <CardDescription>
            El slug se deriva del título y se fija al crear. Al guardar entras
            directo al editor de la obra.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ToastForm action={createArtwork} className="space-y-4">
            <div className="space-y-1.5">
              <Label className={caption} htmlFor="title_es">
                Título (en español)
              </Label>
              <Input id="title_es" name="title_es" placeholder="La noche estrellada" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
              <div className="space-y-1.5">
                <Label className={caption} htmlFor="artist_id">
                  Artista (opcional)
                </Label>
                <NativeSelect id="artist_id" name="artist_id" defaultValue="">
                  <option value="">Sin artista</option>
                  {artists.map((artist) => (
                    <option key={artist.id} value={artist.id}>
                      {artist.name}
                    </option>
                  ))}
                </NativeSelect>
                <p className="text-xs text-muted-foreground">
                  La página del artista lista sus obras publicadas (ADR-0022).
                </p>
              </div>
              <div className="space-y-1.5">
                <Label className={caption} htmlFor="year">
                  Año (opcional)
                </Label>
                <Input id="year" name="year" placeholder="1889" className="w-24" />
              </div>
            </div>
            <Button type="submit">Crear obra</Button>
          </ToastForm>
        </CardContent>
      </Card>
    </main>
  )
}
