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
      <Link to="/" className="back-link">
        ← Cartelera
      </Link>

      {isLoading && <p className="loading-state">Cargando recital…</p>}
      {/* Inexistente, inactivo o id mal formado: el backend responde 404/400 con su mensaje. */}
      {error && (
        <div className="empty-state">
          <p className="section-title text-ink">Recital no encontrado</p>
          <p className="text-muted">{apiErrorMessage(error)}</p>
        </div>
      )}

      {event && (
        <article className="detail-grid">
          <div className="detail-media aspect-[4/3] md:aspect-[3/4]">
            {image ? (
              <img src={image} alt={event.name} className="h-full w-full object-cover" />
            ) : (
              <div className="media-fallback text-9xl">
                {event.artist.name.charAt(0)}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <p className="text-base font-medium tabular-nums text-muted">{formatDate(event.date)}</p>
            <h1 className="detail-title">{event.name}</h1>

            <dl className="grid grid-cols-2 gap-2 sm:gap-3">
              <div className="detail-fact">
                <dt className="fact-term">Entrada</dt>
                <dd className="fact-value">{formatPrice(event.ticketPrice)}</dd>
              </div>
              <div className="detail-fact">
                <dt className="fact-term">Disponibilidad</dt>
                <dd className={`fact-value ${event.soldOut ? "text-danger" : "text-positive"}`}>
                  {event.soldOut ? "Agotado" : "Disponible"}
                </dd>
              </div>
            </dl>

            <Link
              to={`/artists/${event.artist._id}`}
              className="card card-link flex min-h-20 items-center gap-4 p-4 [overflow-wrap:anywhere]"
            >
              {event.artist.imageUrl ? (
                <img src={event.artist.imageUrl} alt="" className="size-12 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="avatar-fallback size-12 shrink-0 rounded-full" />
              )}
              <div>
                <p className="fact-term">Artista · {event.artist.genre}</p>
                <p className="text-lg font-bold">{event.artist.name}</p>
              </div>
            </Link>
          </div>
        </article>
      )}
    </section>
  );
}
