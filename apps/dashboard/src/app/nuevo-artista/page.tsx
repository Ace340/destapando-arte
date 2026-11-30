import { requireEditor } from '@/lib/access'
import { createArtist } from '@/lib/actions'
import { isConfigured } from '@/lib/supabase-server'
import { SetupNotice } from '@/components/setup-notice'
import { ButtonLink } from '@/components/button-link'
import { ToastForm } from '@/components/editor/toast-form'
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

// The artist's creation page (the Artistas section's «Nuevo artista»). A
// name creates the row — the artist page may live with zero obras (the
// taller/[slug] editor's own doc rule); the gancho, bio and Sello are
// enrichment (ADR-0022/0023), added after in the Taller.
export default async function Page() {
  // ADR-0026: the gate answers before anything else, even Supabase setup.
  await requireEditor('/nuevo-artista')
  if (!isConfigured()) return <SetupNotice />

  return (
    <main className="mx-auto w-full max-w-3xl space-y-6 px-6 py-12">
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <ButtonLink variant="link" size="sm" href="/">
            ← catálogo
          </ButtonLink>
        </div>
        <h1 className="text-2xl font-semibold">Nuevo artista</h1>
        <p className="text-muted-foreground">
          El nombre crea la fila; el gancho y la biografía se añaden después
          en su Taller (ADR-0022).
        </p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-lg">El artista — nombre y años</CardTitle>
          <CardDescription>
            El slug se deriva del nombre y se fija al crear. Al guardar entras
            directo a su Taller.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ToastForm action={createArtist} className="space-y-4">
            <div className="space-y-1.5">
              <Label className={caption} htmlFor="name">
                Nombre
              </Label>
              <Input id="name" name="name" placeholder="Diego Velázquez" required />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label className={caption} htmlFor="born_year">
                  Nacimiento (año, opcional)
                </Label>
                <Input id="born_year" name="born_year" type="number" />
              </div>
              <div className="space-y-1.5">
                <Label className={caption} htmlFor="died_year">
                  Fallecimiento (año, opcional)
                </Label>
                <Input id="died_year" name="died_year" type="number" />
              </div>
            </div>
            <Button type="submit">Crear artista</Button>
          </ToastForm>
        </CardContent>
      </Card>
    </main>
  )
}
