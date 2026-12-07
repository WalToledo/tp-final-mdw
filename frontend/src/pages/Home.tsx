import { Link } from "react-router";
import { useGetHealthQuery } from "../app/api";
import { apiErrorMessage } from "../features/artists/artistsApi";
import { formatDate, formatPrice, useGetEventsQuery } from "../features/events/eventsApi";

// Vista pública: cartelera de próximos eventos (modelo events, Francisco).
export default function Home() {
  const { data, isLoading, isError } = useGetHealthQuery();
  // Desde hoy (solo la fecha): un string estable, así no se pide de nuevo en cada render.
  const { data: events, isLoading: loadingEvents, error } = useGetEventsQuery({
    from: new Date().toISOString().slice(0, 10),
  });

  return (
    <section className="space-y-12">
      <header className="space-y-4">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">En vivo · Próximas fechas</p>
        <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">
          La <span className="text-neon">cartelera</span>
          <br />
          de la ciudad
        </h1>
        <p className="max-w-xl text-lg text-zinc-400">
          Recitales, festivales y shows. Elegí fecha, mirá quién toca y no te pierdas ninguno.
        </p>
      </header>

      {loadingEvents && <p className="text-zinc-400">Cargando cartelera…</p>}
      {error && <p role="alert" className="text-red-400">{apiErrorMessage(error)}</p>}
      {events?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-3xl uppercase text-zinc-300">Sin fechas</p>
          <p className="mt-2 text-zinc-500">Todavía no hay recitales anunciados.</p>
        </div>
      )}

      {!!events?.length && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <li
              key={event._id}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-neon"
            >
              <Link to={`/events/${event._id}`} className="block">
                <div className="relative aspect-[4/3] overflow-hidden bg-white/5">
                  {event.posterUrl || event.artist.imageUrl ? (
                    <img
                      src={event.posterUrl || event.artist.imageUrl}
                      alt={event.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-7xl uppercase text-white/10">
                      {event.artist.name.charAt(0)}
                    </div>
                  )}
                  {event.soldOut && (
                    <span className="absolute right-3 top-3 rounded-full bg-neon px-3 py-1 text-xs font-bold uppercase tracking-widest">
                      Agotado
                    </span>
                  )}
                </div>
                <div className="space-y-2 p-5">
                  <p className="text-xs font-bold uppercase tracking-widest text-amber">{formatDate(event.date)}</p>
                  <h2 className="font-display text-3xl uppercase leading-none">{event.name}</h2>
                  <p className="flex justify-between text-sm text-zinc-400">
                    <span>{event.artist.name}</span>
                    <span>{formatPrice(event.ticketPrice)}</span>
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {/* Indicador temporal para verificar el deploy (frontend → /api → backend → Atlas). */}
      <p className="text-xs text-zinc-600">
        Estado de la API:{" "}
        {isLoading ? "consultando…" : isError ? "sin conexión" : `${data?.status} (base: ${data?.db})`}
      </p>
    </section>
  );
}
