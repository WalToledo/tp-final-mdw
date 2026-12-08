import { useEffect, useState } from "react";
import { Link } from "react-router";
import ConfirmModal from "../../components/ConfirmModal";
import Pagination from "../../components/Pagination";
import { apiErrorMessage } from "../../features/artists/artistsApi";
import EventForm from "../../features/events/EventForm";
import {
  type Event,
  formatDate,
  formatPrice,
  useCreateEventMutation,
  useDeleteEventMutation,
  useGetEventsQuery,
  useSetEventActiveMutation,
  useUpdateEventMutation,
} from "../../features/events/eventsApi";

// Admin de recitales (Francisco): listar, crear, editar, baja lógica, reactivar y baja física.
type Editing = { mode: "create" } | { mode: "edit"; event: Event } | null;
type Pending = { kind: "deactivate" | "delete"; event: Event } | null;

const actionClass = "table-action";

export default function AdminEvents() {
  const [page, setPage] = useState(1);
  const { data, isLoading, error } = useGetEventsQuery({ includeInactive: true, page, limit: 10 });
  const events = data?.data;
  // Si se elimina el último recital de la última página, vuelve a la anterior.
  useEffect(() => {
    if (data && data.totalPages > 0 && page > data.totalPages) setPage(data.totalPages);
  }, [data, page]);
  const [createEvent] = useCreateEventMutation();
  const [updateEvent] = useUpdateEventMutation();
  const [setActive, { isLoading: togglingActive }] = useSetEventActiveMutation();
  const [deleteEvent, { isLoading: deleting }] = useDeleteEventMutation();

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
    const { kind, event } = pending;
    await run(() =>
      kind === "delete" ? deleteEvent(event._id).unwrap() : setActive({ id: event._id, active: false }).unwrap(),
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
          <h1 className="admin-title">Recitales</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ mode: "create" })}
            className="btn btn-primary"
          >
            + Nuevo recital
          </button>
        )}
      </header>

      {editing && (
        <EventForm
          // key: al pasar de un evento a otro, el formulario se reinicia con sus valores.
          key={editing.mode === "edit" ? editing.event._id : "new"}
          event={editing.mode === "edit" ? editing.event : undefined}
          onCancel={() => setEditing(null)}
          onSubmit={async (values) => {
            if (editing.mode === "edit") await updateEvent({ id: editing.event._id, changes: values }).unwrap();
            // En el alta el formulario siempre manda todos los campos requeridos.
            else await createEvent(values as Required<typeof values>).unwrap();
            setEditing(null);
          }}
        />
      )}

      {actionError && (
        <p role="alert" className="notice-error">
          {actionError}
        </p>
      )}

      {isLoading && <p className="loading-state">Cargando recitales…</p>}
      {error && <p role="alert" className="notice-error">{apiErrorMessage(error)}</p>}
      {events?.length === 0 && <p className="empty-state">Todavía no hay recitales cargados.</p>}

      {!!events?.length && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead className="bg-raised">
              <tr>
                <th>Recital</th>
                <th>Artista</th>
                <th>Fecha</th>
                <th className="text-right">Entrada</th>
                <th>Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="align-middle">
              {events.map((event) => (
                <tr key={event._id} className={event.active ? "" : "text-muted"}>
                  <td className="font-medium">
                    <div className="flex items-center gap-3 [overflow-wrap:anywhere]">
                      {event.posterUrl ? (
                        <img src={event.posterUrl} alt="" className="size-9 shrink-0 rounded-control object-cover" />
                      ) : (
                        <span className="avatar-fallback size-9 shrink-0 rounded-control" />
                      )}
                      {event.name}
                    </div>
                  </td>
                  <td>{event.artist.name}</td>
                  <td className="whitespace-nowrap">{formatDate(event.date)}</td>
                  <td className="text-right whitespace-nowrap">
                    {formatPrice(event.ticketPrice)}
                    {event.soldOut && <span className="badge badge-sold block">Agotado</span>}
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        event.active ? "badge-live" : "badge-idle"
                      }`}
                    >
                      {event.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td>
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => setEditing({ mode: "edit", event })}
                        className={`${actionClass} text-ink`}
                      >
                        Editar
                      </button>
                      {event.active ? (
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "deactivate", event })}
                          className={`${actionClass} text-amber`}
                        >
                          Dar de baja
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={togglingActive}
                            onClick={() => run(() => setActive({ id: event._id, active: true }).unwrap())}
                            className={`${actionClass} text-positive`}
                          >
                            Reactivar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPending({ kind: "delete", event })}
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
        title={pending?.kind === "delete" ? "Eliminar recital" : "Dar de baja"}
        message={
          pending?.kind === "delete"
            ? `"${pending.event.name}" se va a eliminar definitivamente. Esta acción no se puede deshacer.`
            : `"${pending?.event.name}" deja de verse en la cartelera. Podés reactivarlo después.`
        }
        confirmLabel={pending?.kind === "delete" ? "Eliminar" : "Dar de baja"}
        busy={togglingActive || deleting}
        onConfirm={confirmPending}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
