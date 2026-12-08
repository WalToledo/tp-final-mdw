import { Link, useParams } from "react-router";
import { apiErrorMessage, useGetArtistQuery } from "../features/artists/artistsApi";
import { formatDate, formatPrice, today, useGetEventsQuery } from "../features/events/eventsApi";

// Vista pública: detalle de un artista (modelo artists, Walter).
export default function ArtistDetail() {
  const { id = "" } = useParams();
  const { data: artist, isLoading, error } = useGetArtistQuery(id);
  // shortcut: muestra hasta 50 fechas del artista sin paginar; alcanza para la cartelera actual.
  const { data: eventsPage } = useGetEventsQuery({ artist: id, from: today(), limit: 50 }, { skip: !artist });
  const events = eventsPage?.data;

  return (
    <section className="space-y-8">
      <Link to="/artists" className="back-link">
        ← Artistas
      </Link>

      {isLoading && <p role="status" className="loading-state">Cargando artista…</p>}
      {/* Inexistente, inactivo o id mal formado: el backend responde 404/400 con su mensaje. */}
      {error && (
        <div className="empty-state">
          <p className="section-title text-ink">Artista no encontrado</p>
          <p className="text-muted">{apiErrorMessage(error)}</p>
        </div>
      )}

      {artist && (
        <article className="detail-grid">
          <div className="detail-media aspect-[4/3] md:aspect-square">
            {artist.imageUrl ? (
              <img src={artist.imageUrl} alt={artist.name} className="h-full w-full object-cover" />
            ) : (
              <div className="media-fallback text-9xl">
                {artist.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <h1 className="detail-title">{artist.name}</h1>
            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              {[
                ["Género", artist.genre],
                ["Debut", artist.debutYear],
                ["Origen", artist.international ? "Internacional" : "Nacional"],
              ].map(([label, value]) => (
                <div key={label} className="detail-fact">
                  <dt className="fact-term">{label}</dt>
                  <dd className="fact-value">{value}</dd>
                </div>
              ))}
            </dl>

            <div className="space-y-3">
              <h2 className="section-title">Próximos shows</h2>
              {events?.length ? (
                <ul className="card divide-y divide-line">
                  {events.map((event) => (
                    <li key={event._id}>
                      <Link
                        to={`/events/${event._id}`}
                        className="show-link"
                      >
                        <span>
                          <span className="block text-sm tabular-nums text-muted">
                            {formatDate(event.date)}
                          </span>
                          <span className="font-medium">{event.name}</span>
                        </span>
                        <span className="text-sm text-muted">
                          {event.soldOut ? <span className="badge badge-sold">Agotado</span> : formatPrice(event.ticketPrice)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="empty-state text-sm">Todavía no hay fechas anunciadas.</p>
              )}
            </div>
          </div>
        </article>
      )}
    </section>
  );
}
