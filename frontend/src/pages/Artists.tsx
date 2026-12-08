import { useState } from "react";
import { Link } from "react-router";
import Pagination from "../components/Pagination";
import { apiErrorMessage, useGetArtistsQuery } from "../features/artists/artistsApi";

// Vista pública: listado de artistas activos (modelo artists, Walter).
export default function Artists() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetArtistsQuery({ page, limit: 6 });
  const artists = data?.data;

  return (
    <section className="space-y-8 lg:space-y-10">
      <header className="page-heading">
        <h1 className="page-title">Artistas</h1>
      </header>

      {isLoading && (
        <p role="status" className="loading-state">Cargando artistas…</p>
      )}
      {error && <p role="alert" className="notice-error">{apiErrorMessage(error)}</p>}
      {artists?.length === 0 && (
        <div className="empty-state">
          <p className="section-title text-ink">Sin artistas</p>
          <p className="text-muted">Todavía no se publicaron artistas.</p>
        </div>
      )}

      {!!artists?.length && (
        <ul className="catalog-grid">
          {artists.map((artist) => (
            <li
              key={artist._id}
              className="min-w-0"
            >
              <Link to={`/artists/${artist._id}`} className="catalog-card">
                <div className="card-media">
                  {artist.imageUrl ? (
                    <img
                      src={artist.imageUrl}
                      alt={artist.name}
                      className="size-full object-cover"
                    />
                  ) : (
                    <div className="media-fallback">
                      {artist.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="card-body">
                  <h2 className="card-title">{artist.name}</h2>
                  <p className="card-meta">
                    <span className="font-bold text-ink capitalize">{artist.genre}</span>
                    <span>Desde {artist.debutYear}</span>
                    {artist.international && <span>Internacional</span>}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}
    </section>
  );
}
