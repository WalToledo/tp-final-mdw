import { Link, useParams } from "react-router";
import { apiErrorMessage } from "../features/artists/artistsApi";
import { formatDate, formatPrice, useGetEventQuery } from "../features/events/eventsApi";

// Vista pública: detalle de un recital con su artista (modelo events, Francisco).
export default function EventDetail() {
  const { id = "" } = useParams();
  const { data: event, isLoading, error } = useGetEventQuery(id);
  const image = event?.posterUrl || event?.artist.imageUrl;

  return (
    <section className="space-y-8">
      <Link to="/" className="text-sm font-bold uppercase tracking-[0.3em] text-amber hover:underline">
        ← Cartelera
      </Link>

      {isLoading && <p className="text-zinc-400">Cargando recital…</p>}
      {/* Inexistente, inactivo o id mal formado: el backend responde 404/400 con su mensaje. */}
      {error && (
        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-3xl uppercase text-zinc-300">Recital no encontrado</p>
          <p className="mt-2 text-zinc-500">{apiErrorMessage(error)}</p>
        </div>
      )}

      {event && (
        <article className="grid gap-8 md:grid-cols-[2fr_3fr]">
          <div className="aspect-[3/4] overflow-hidden rounded-2xl border border-white/10 bg-white/5">
            {image ? (
              <img src={image} alt={event.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center font-display text-9xl uppercase text-white/10">
                {event.artist.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">{formatDate(event.date)}</p>
            <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">{event.name}</h1>

            <dl className="grid grid-cols-2 gap-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="text-xs uppercase tracking-widest text-zinc-400">Entrada</dt>
                <dd className="mt-1 font-display text-2xl uppercase text-amber">{formatPrice(event.ticketPrice)}</dd>
              </div>
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <dt className="text-xs uppercase tracking-widest text-zinc-400">Disponibilidad</dt>
                <dd className={`mt-1 font-display text-2xl uppercase ${event.soldOut ? "text-neon" : "text-emerald-300"}`}>
                  {event.soldOut ? "Agotado" : "Disponible"}
                </dd>
              </div>
            </dl>

            <Link
              to={`/artists/${event.artist._id}`}
              className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-neon"
            >
              {event.artist.imageUrl ? (
                <img src={event.artist.imageUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <span className="h-14 w-14 rounded-full bg-white/10" />
              )}
              <div>
                <p className="text-xs uppercase tracking-widest text-zinc-400">Artista · {event.artist.genre}</p>
                <p className="font-display text-2xl uppercase">{event.artist.name}</p>
              </div>
            </Link>
          </div>
        </article>
      )}
    </section>
  );
}
