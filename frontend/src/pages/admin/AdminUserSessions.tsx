import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import ConfirmModal from "../../components/ConfirmModal";
import { authClient } from "../../features/auth/authClient";

// Sesiones de un usuario (Francisco, OPT-SES): listar las activas y revocar una o todas
// con el plugin admin de Better Auth. Una sesión revocada deja de funcionar al instante.
type Session = { id: string; token: string; createdAt: Date; expiresAt: Date; ipAddress?: string | null; userAgent?: string | null };
type Pending = { kind: "one"; session: Session } | { kind: "all" } | null;

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });

export default function AdminUserSessions() {
  const { id = "" } = useParams();
  const [email, setEmail] = useState<string | null>(null);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [saving, setSaving] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    Promise.all([
      authClient.admin.getUser({ query: { id } }),
      authClient.admin.listUserSessions({ userId: id }),
    ]).then(([user, list]) => {
      if (stale) return;
      setLoading(false);
      if (user.error || list.error) return setError((user.error ?? list.error)?.message ?? "No se pudieron cargar las sesiones");
      setError(null);
      setEmail(user.data.email);
      // Solo las vigentes: Better Auth guarda también las vencidas hasta limpiarlas.
      setSessions(list.data.sessions.filter((s) => new Date(s.expiresAt) > new Date()));
    });
    return () => {
      stale = true;
    };
  }, [id, reloadKey]);

  const confirmRevoke = async () => {
    if (!pending) return;
    setSaving(true);
    const { error } =
      pending.kind === "all"
        ? await authClient.admin.revokeUserSessions({ userId: id })
        : await authClient.admin.revokeUserSession({ sessionToken: pending.session.token });
    setSaving(false);
    setPending(null);
    if (error) return setError(error.message ?? "No se pudo revocar la sesión");
    setReloadKey((k) => k + 1);
  };

  return (
    <section className="space-y-8">
      <header className="admin-heading">
        <div className="space-y-2">
          <Link to="/admin/users" className="back-link">
            ← Usuarios
          </Link>
          <h1 className="admin-title">Sesiones</h1>
          {email && <p className="text-muted [overflow-wrap:anywhere]">{email}</p>}
        </div>
        {sessions.length > 0 && (
          <button type="button" onClick={() => setPending({ kind: "all" })} className="btn text-danger">
            Revocar todas
          </button>
        )}
      </header>

      {error && (
        <p role="alert" className="notice-error">
          {error}
        </p>
      )}
      {loading && <p role="status" className="loading-state">Cargando sesiones…</p>}
      {!loading && !error && sessions.length === 0 && <p className="empty-state">Este usuario no tiene sesiones activas.</p>}

      {sessions.length > 0 && (
        <div className="table-wrap">
          <table className="admin-table">
            <thead className="bg-raised">
              <tr>
                <th>Inicio</th>
                <th>Vence</th>
                <th>IP</th>
                <th>Navegador</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="align-middle">
              {sessions.map((session) => (
                <tr key={session.id}>
                  <td className="whitespace-nowrap">{dateTime.format(new Date(session.createdAt))}</td>
                  <td className="whitespace-nowrap">{dateTime.format(new Date(session.expiresAt))}</td>
                  <td>{session.ipAddress || "—"}</td>
                  <td className="max-w-80 text-xs [overflow-wrap:anywhere]">{session.userAgent || "—"}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      onClick={() => setPending({ kind: "one", session })}
                      className="table-action text-danger"
                    >
                      Revocar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        open={!!pending}
        title={pending?.kind === "all" ? "Revocar todas las sesiones" : "Revocar sesión"}
        message={
          pending?.kind === "all"
            ? `${email} queda deslogueado en todos sus dispositivos.`
            : `${email} queda deslogueado en ese dispositivo.`
        }
        confirmLabel="Revocar"
        busy={saving}
        onConfirm={confirmRevoke}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
