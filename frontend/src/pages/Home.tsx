import { Link } from "react-router";
import { useState } from "react";
import BackToTop from "../components/BackToTop";
import Pagination from "../components/Pagination";
import { useGetHealthQuery } from "../app/api";
import { apiErrorMessage } from "../features/artists/artistsApi";
import { formatPrice, today, useGetEventsQuery } from "../features/events/eventsApi";

// Vista pública: cartelera de próximos eventos (modelo events, Francisco).
// La fecha va partida como en una agenda de recitales: el día grande y debajo mes y hora.
const dayFormat = new Intl.DateTimeFormat("es-AR", { day: "numeric" });
const monthFormat = new Intl.DateTimeFormat("es-AR", { month: "short", year: "numeric" });
const timeFormat = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", hour12: false });

export default function Home() {
  const { data, isLoading, isError } = useGetHealthQuery();
  const [page, setPage] = useState(1);
  const { data: eventsPage, isLoading: loadingEvents, error } = useGetEventsQuery({ from: today(), page, limit: 10 });
  const events = eventsPage?.data;

  return (
    <section className="space-y-8 lg:space-y-10">
      <header className="home-hero">
        <h1 className="hero-title">
          <span>La cartelera</span>{" "}
          <span>de la ciudad</span>
        </h1>
        {/* El hero tapa la agenda en pantallas chicas: este enlace avisa que abajo están las fechas. */}
        <a href="#proximas-fechas" className="hero-cta">
          Ver próximas fechas
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 lg:size-5">
            <path d="M8 2v11M3 8.5 8 13.5 13 8.5" fill="none" stroke="currentColor" strokeWidth="2" />
          </svg>
        </a>
      </header>

      <h2 id="proximas-fechas" className="section-title mb-4 scroll-mt-24">Próximas fechas</h2>
      {loadingEvents && (
        <p role="status" className="loading-state">Cargando cartelera…</p>
      )}
      {error && <p role="alert" className="notice-error">{apiErrorMessage(error)}</p>}
      {events?.length === 0 && (
        <div className="empty-state">
          <p className="section-title text-ink">Sin fechas</p>
          <p className="text-muted">Todavía no hay recitales anunciados.</p>
        </div>
      )}

      {!!events?.length && (
        <ul className="divide-y divide-line border-y border-line">
          {events.map((event) => (
            <li key={event._id}>
              <Link to={`/events/${event._id}`} className="event-row">
                <time dateTime={event.date} className="event-date">
                  <span className="event-day">{dayFormat.format(new Date(event.date))}</span>
                  <span>{monthFormat.format(new Date(event.date))}</span>
                  <span>{timeFormat.format(new Date(event.date))} h</span>
                </time>
                <div className="event-poster">
                  {event.posterUrl || event.artist.imageUrl ? (
                    <img
                      src={event.posterUrl || event.artist.imageUrl}
                      alt={event.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="media-fallback">{event.artist.name.charAt(0)}</div>
                  )}
                </div>
                <div className="event-billing">
                  <h2 className="event-title">{event.name}</h2>
                  <p className="mt-1 text-sm text-muted">{event.artist.name}</p>
                </div>
                <div className="event-price">
                  <span>{formatPrice(event.ticketPrice)}</span>
                  {event.soldOut && <span className="badge badge-sold">Agotado</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {eventsPage && <Pagination page={eventsPage.page} totalPages={eventsPage.totalPages} onChange={setPage} />}

      {/* Indicador temporal para verificar el deploy (frontend → /api → backend → Atlas). */}
      <p className="border-t border-line pt-4 text-xs text-muted">
        Estado de la API:{" "}
        {isLoading ? "consultando…" : isError ? "sin conexión" : `${data?.status} (base: ${data?.db})`}
      </p>
      <BackToTop />
    </section>
  );
}
