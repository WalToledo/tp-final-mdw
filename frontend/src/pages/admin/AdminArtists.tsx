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

const actionClass = "table-action";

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
      <header className="admin-heading">
        <div className="space-y-2">
          <Link to="/admin" className="back-link">
            ← Backstage
          </Link>
          <h1 className="admin-title">Artistas</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ mode: "create" })}
            className="btn btn-primary"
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
        <p role="alert" className="notice-error">
          {actionError}
        </p>
      )}

      {isLoading && <p className="loading-state">Cargando artistas…</p>}
      {error && <p role="alert" className="notice-error">{apiErrorMessage(error)}</p>}
      {artists?.length === 0 && <p className="empty-state">Todavía no hay artistas cargados.</p>}

      {!!artists?.length && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead className="bg-raised">
              <tr>
                <th>Nombre</th>
                <th>Género</th>
                <th>Debut</th>
                <th>Internacional</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="align-middle">
              {artists.map((artist) => (
                <tr key={artist._id} className={artist.active ? "" : "text-muted"}>
                  <td className="font-medium">
                    <div className="flex items-center gap-3 [overflow-wrap:anywhere]">
                      {artist.imageUrl ? (
                        <img src={artist.imageUrl} alt="" className="size-9 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="avatar-fallback size-9 shrink-0 rounded-full" />
                      )}
                      {artist.name}
                    </div>
                  </td>
                  <td className="capitalize">{artist.genre}</td>
                  <td>{artist.debutYear}</td>
                  <td>{artist.international ? "Sí" : "No"}</td>
                  <td>
                    <span
                      className={`badge ${
                        artist.active ? "badge-live" : "badge-idle"
                      }`}
                    >
                      {artist.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ mode: "edit", artist })}
                        className={`${actionClass} text-ink`}
                      >
                        Editar
                      </button>
                      {artist.active ? (
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "deactivate", artist })}
                          className={`${actionClass} text-amber`}
                        >
                          Dar de baja
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={togglingActive}
                            onClick={() => run(() => setActive({ id: artist._id, active: true }).unwrap())}
                            className={`${actionClass} text-positive`}
                          >
                            Reactivar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPending({ kind: "delete", artist })}
                            className={`${actionClass} text-danger`}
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
