import { Link, useParams } from "react-router";
import { apiErrorMessage, useGetArtistQuery } from "../features/artists/artistsApi";

// Vista pública: detalle de un artista (modelo artists, Walter).
export default function ArtistDetail() {
  const { id = "" } = useParams();
  const { data: artist, isLoading, error } = useGetArtistQuery(id);

  return (
    <section className="space-y-8">
      <Link to="/artists" className="text-sm font-bold uppercase tracking-[0.3em] text-amber hover:underline">
        ← Line-up
      </Link>

      {isLoading && <p className="text-zinc-400">Cargando artista…</p>}
      {/* Inexistente, inactivo o id mal formado: el backend responde 404/400 con su mensaje. */}
      {error && (
        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-3xl uppercase text-zinc-300">Artista no encontrado</p>
          <p className="mt-2 text-zinc-500">{apiErrorMessage(error)}</p>
        </div>
      )}

      {artist && (
        <article className="grid gap-8 md:grid-cols-[2fr_3fr]">
          <div className="aspect-square overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            {artist.imageUrl ? (
              <img src={artist.imageUrl} alt={artist.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-9xl uppercase text-white/10">
                {artist.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">{artist.name}</h1>
            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {[
                ["Género", artist.genre],
                ["Debut", artist.debutYear],
                ["Origen", artist.international ? "Internacional" : "Nacional"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                  <dt className="text-xs uppercase tracking-widest text-zinc-400">{label}</dt>
                  <dd className="mt-1 font-display text-2xl uppercase text-amber">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="space-y-3">
              <h2 className="font-display text-3xl uppercase">Próximos shows</h2>
              {/* shortcut: el modelo events todavía no existe; cuando esté, listar GET /api/events?artist=:id acá. */}
              <p className="text-zinc-500">Todavía no hay fechas anunciadas.</p>
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
