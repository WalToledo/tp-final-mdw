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
    <section className="space-y-10">
      <header className="space-y-4">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">Line-up</p>
        <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">Artistas</h1>
      </header>

      {isLoading && <p className="text-zinc-400">Cargando artistas…</p>}
      {error && <p role="alert" className="text-red-400">{apiErrorMessage(error)}</p>}
      {artists?.length === 0 && (
        <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
          <p className="font-display text-3xl uppercase text-zinc-300">Sin artistas</p>
          <p className="mt-2 text-zinc-500">Todavía no hay artistas en el line-up.</p>
        </div>
      )}

      {!!artists?.length && (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {artists.map((artist) => (
            <li
              key={artist._id}
              className="group overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] transition hover:border-neon"
            >
              <Link to={`/artists/${artist._id}`} className="block">
                <div className="aspect-[4/3] overflow-hidden bg-white/5">
                  {artist.imageUrl ? (
                    <img
                      src={artist.imageUrl}
                      alt={artist.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center font-display text-7xl uppercase text-white/10">
                      {artist.name.charAt(0)}
                    </div>
                  )}
                </div>
                <div className="space-y-2 p-5">
                  <h2 className="font-display text-3xl uppercase leading-none">{artist.name}</h2>
                  <p className="flex flex-wrap gap-x-3 text-xs uppercase tracking-widest text-zinc-400">
                    <span className="text-amber">{artist.genre}</span>
                    <span>Desde {artist.debutYear}</span>
                    {artist.international && <span className="text-neon">Internacional</span>}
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
