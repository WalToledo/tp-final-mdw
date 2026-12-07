import { useState } from "react";
import { Link } from "react-router";
import ConfirmModal from "../../components/ConfirmModal";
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

const actionClass = "text-xs font-medium uppercase tracking-widest transition-colors disabled:opacity-40";

export default function AdminEvents() {
  const { data: events, isLoading, error } = useGetEventsQuery({ includeInactive: true });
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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Link to="/admin" className="text-sm font-bold uppercase tracking-[0.3em] text-amber hover:underline">
            ← Backstage
          </Link>
          <h1 className="font-display text-6xl uppercase">Recitales</h1>
        </div>
        {!editing && (
          <button
            type="button"
            onClick={() => setEditing({ mode: "create" })}
            className="rounded-full bg-neon px-5 py-2 text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.4)] hover:brightness-110"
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
        <p role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
          {actionError}
        </p>
      )}

      {isLoading && <p className="text-zinc-400">Cargando recitales…</p>}
      {error && <p role="alert" className="text-red-400">{apiErrorMessage(error)}</p>}
      {events?.length === 0 && <p className="text-zinc-400">Todavía no hay recitales cargados.</p>}

      {!!events?.length && (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-4 py-3">Recital</th>
                <th className="px-4 py-3">Artista</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Entrada</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {events.map((event) => (
                <tr key={event._id} className={event.active ? "" : "text-zinc-500"}>
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-3">
                      {event.posterUrl ? (
                        <img src={event.posterUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
                      ) : (
                        <span className="h-9 w-9 rounded-lg bg-white/10" />
                      )}
                      {event.name}
                    </div>
                  </td>
                  <td className="px-4 py-3">{event.artist.name}</td>
                  <td className="px-4 py-3 whitespace-nowrap">{formatDate(event.date)}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatPrice(event.ticketPrice)}
                    {event.soldOut && <span className="ml-2 text-xs uppercase text-neon">Agotado</span>}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs uppercase tracking-widest ${
                        event.active ? "bg-emerald-500/15 text-emerald-300" : "bg-white/10 text-zinc-400"
                      }`}
                    >
                      {event.active ? "Activo" : "Inactivo"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-4">
                      <button
                        type="button"
                        onClick={() => setEditing({ mode: "edit", event })}
                        className={`${actionClass} text-zinc-300 hover:text-white`}
                      >
                        Editar
                      </button>
                      {event.active ? (
                        <button
                          type="button"
                          onClick={() => setPending({ kind: "deactivate", event })}
                          className={`${actionClass} text-amber hover:brightness-125`}
                        >
                          Dar de baja
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            disabled={togglingActive}
                            onClick={() => run(() => setActive({ id: event._id, active: true }).unwrap())}
                            className={`${actionClass} text-emerald-300 hover:brightness-125`}
                          >
                            Reactivar
                          </button>
                          <button
                            type="button"
                            onClick={() => setPending({ kind: "delete", event })}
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
