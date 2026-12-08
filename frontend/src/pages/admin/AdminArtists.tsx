import { useEffect, useState } from "react";
import { Link } from "react-router";
import ConfirmModal from "../../components/ConfirmModal";
import Pagination from "../../components/Pagination";
import ArtistForm from "../../features/artists/ArtistForm";
import {
  type Artist,
  apiErrorMessage,
  useCreateArtistMutation,
  useDeleteArtistMutation,
  useGetArtistsQuery,
  useSetArtistActiveMutation,
  useUpdateArtistMutation,
} from "../../features/artists/artistsApi";

// Admin de artistas (Walter): listar, crear, editar, baja lógica, reactivar y baja física.
type Editing = { mode: "create" } | { mode: "edit"; artist: Artist } | null;
type Pending = { kind: "deactivate" | "delete"; artist: Artist } | null;

const actionClass = "text-xs font-medium uppercase tracking-widest transition-colors disabled:opacity-40";

export default function AdminArtists() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetArtistsQuery({ includeInactive: true, page, limit: 5 });
  const artists = data?.data;

  // Si una baja física vacía la última página, vuelve a la anterior.
  useEffect(() => {
    if (data && data.totalPages > 0 && page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);
  const [createArtist] = useCreateArtistMutation();
  const [updateArtist] = useUpdateArtistMutation();
  const [setActive, { isLoading: togglingActive }] = useSetArtistActiveMutation();
  const [deleteArtist, { isLoading: deleting }] = useDeleteArtistMutation();

  const [editing, setEditing] = useState<Editing>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setActionError(null);
    try {
      await action();
    } catch (err) {
      setActionError(apiErrorMessage(err));
    }
  };

  const confirmPending = async () => {
    if (!pending) return;
    const { kind, artist } = pending;
    await run(() =>
      kind === "delete" ? deleteArtist(artist._id).unwrap() : setActive({ id: artist._id, active: false }).unwrap(),
    );
    setPending(null);
  };

  return (
    <section className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Link to="/admin" className="text-sm font-bold uppercase tracking-[0.3em] text-amber hover:underline">
            ← Backstage
          </Link>
          <h1 className="font-display text-6xl uppercase">Artistas</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ mode: "create" })}
            className="rounded-full bg-neon px-5 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.4)] hover:brightness-110"
          >
            + Nuevo artista
          </button>
        )}
      </header>

      {editing && (
        <ArtistForm
          // key: al pasar de un artista a otro, el formulario se reinicia con sus valores.
          key={editing.mode === "edit" ? editing.artist._id : "new"}
          artist={editing.mode === "edit" ? editing.artist : undefined}
          onCancel={() => setEditing(null)}
          onSubmit={async (values) => {
            if (editing.mode === "edit") await updateArtist({ id: editing.artist._id, changes: values }).unwrap();
            else await createArtist(values).unwrap();
            setEditing(null);
          }}
        />
      )}

      {actionError && (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
          {actionError}
        </p>
      )}

      {isLoading && <p className="text-zinc-400">Cargando artistas…</p>}
      {error && <p role="alert" className="text-red-400">{apiErrorMessage(error)}</p>}
      {artists?.length === 0 && <p className="text-zinc-400">Todavía no hay artistas cargados.</p>}

      {!!artists?.length && (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Género</th>
                <th className="px-4 py-3">Debut</th>
                <th className="px-4 py-3">Internacional</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {artists.map((artist) => (
                <tr key={artist._id} className={artist.active ? "" : "text-zinc-500"}>
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-3">
                      {artist.imageUrl ? (
                        <img src={artist.imageUrl} alt="" className="h-9 w-9 rounded-full object-cover" />
                      ) : (
                        <span className="h-9 w-9 rounded-full bg-white/10" />
                      )}
                      {artist.name}
                    </div>
                  </td>
                  <td className="px-4 py-3 capitalize">{artist.genre}</td>
                  <td className="px-4 py-3">{artist.debutYear}</td>
                  <td className="px-4 py-3">{artist.international ? "Sí" : "No"}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs uppercase tracking-widest ${
                        artist.active ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-zinc-400"
                      }`}
                    >
                      {artist.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-4">
                      <button
                        type="button"
                        onClick={() => setEditing({ mode: "edit", artist })}
                        className={`${actionClass} text-zinc-300 hover:text-white`}
                      >
                        Editar
                      </button>
                      {artist.active ? (
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "deactivate", artist })}
                          className={`${actionClass} text-amber hover:brightness-125`}
                        >
                          Dar de baja
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={togglingActive}
                            onClick={() => run(() => setActive({ id: artist._id, active: true }).unwrap())}
                            className={`${actionClass} text-emerald-300 hover:brightness-125`}
                          >
                            Reactivar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPending({ kind: "delete", artist })}
                            className={`${actionClass} text-red-400 hover:text-red-300`}
                          >
                            Eliminar
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data && <Pagination page={data.page} totalPages={data.totalPages} onChange={setPage} />}

      <ConfirmModal
        open={!!pending}
        title={pending?.kind === "delete" ? "Eliminar artista" : "Dar de baja"}
        message={
          pending?.kind === "delete"
            ? `"${pending.artist.name}" se va a eliminar definitivamente. Esta acción no se puede deshacer.`
            : `"${pending?.artist.name}" deja de verse en la vista pública. Podés reactivarlo después.`
        }
        confirmLabel={pending?.kind === "delete" ? "Eliminar" : "Dar de baja"}
        busy={togglingActive || deleting}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
