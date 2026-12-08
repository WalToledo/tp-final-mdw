import { type FormEvent, useEffect, useState } from "react";
import { Link } from "react-router";
import { useGetMeQuery } from "../../app/api";
import ConfirmModal from "../../components/ConfirmModal";
import Pagination from "../../components/Pagination";
import { authClient } from "../../features/auth/authClient";

// Admin de usuarios (Walter, OPT-SES): lista paginada con limit/offset del plugin admin
// de Better Auth, búsqueda por email y cambio de rol con confirmación.
type Role = "user" | "admin";
type User = { id: string; name: string; email: string; role?: string | null; createdAt: Date };
type Pending = { user: User; role: Role } | null;

const LIMIT = 5;

export default function AdminUsers() {
  const { data: me } = useGetMeQuery();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState<User[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<Pending>(null);
  const [saving, setSaving] = useState(false);

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    // Si cambia la búsqueda o la página antes de que vuelva la respuesta anterior, se descarta:
    // si no, una respuesta vieja (por ejemplo, la lista sin filtro) pisa a la nueva.
    let stale = false;
    setLoading(true);
    authClient.admin
      .listUsers({
        query: {
          limit: LIMIT,
          offset: (page - 1) * LIMIT,
          sortBy: "createdAt",
          sortDirection: "desc",
          ...(search && { searchValue: search, searchField: "email", searchOperator: "contains" }),
        },
      })
      .then(({ data, error }) => {
        if (stale) return;
        setLoading(false);
        if (error) return setError(error.message ?? "No se pudieron cargar los usuarios");
        setError(null);
        setUsers(data.users);
        setTotal(data.total);
      });
    return () => {
      stale = true;
    };
  }, [page, search, reloadKey]);

  const onSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSearch(String(new FormData(e.currentTarget).get("q") ?? "").trim());
    setPage(1);
  };

  const confirmRole = async () => {
    if (!pending) return;
    setSaving(true);
    const { error } = await authClient.admin.setRole({ userId: pending.user.id, role: pending.role });
    setSaving(false);
    setPending(null);
    if (error) return setError(error.message ?? "No se pudo cambiar el rol");
    setReloadKey((k) => k + 1);
  };

  const totalPages = Math.ceil(total / LIMIT);

  return (
    <section className="space-y-8">
      <header className="space-y-2">
        <Link to="/admin" className="text-sm font-bold uppercase tracking-[0.3em] text-amber hover:underline">
          ← Backstage
        </Link>
        <h1 className="font-display text-6xl uppercase">Usuarios</h1>
      </header>

      <form onSubmit={onSearch} role="search" className="flex gap-3">
        <input
          name="q"
          type="search"
          aria-label="Buscar por email"
          placeholder="Buscar por email"
          className="w-full max-w-sm rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm outline-none focus:border-neon"
        />
        <button
          type="submit"
          className="rounded-full border border-white/15 px-5 py-2 text-xs font-bold uppercase tracking-widest hover:border-neon"
        >
          Buscar
        </button>
      </form>

      {error && (
        <p role="alert" className="rounded-md border border-red-900 bg-red-950 px-3 py-2 text-sm text-red-300">
          {error}
        </p>
      )}
      {loading && <p className="text-zinc-400">Cargando usuarios…</p>}
      {!loading && users.length === 0 && <p className="text-zinc-400">No hay usuarios que coincidan.</p>}

      {users.length > 0 && (
        <div className="overflow-x-auto rounded-2xl border border-white/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-white/5 text-xs uppercase tracking-widest text-zinc-400">
              <tr>
                <th className="px-4 py-3">Nombre</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Alta</th>
                <th className="px-4 py-3">Rol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {users.map((user) => {
                const role: Role = user.role === "admin" ? "admin" : "user";
                const isMe = user.id === me?.user.id;
                return (
                  <tr key={user.id}>
                    <td className="px-4 py-3 font-medium">{user.name}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3">{new Date(user.createdAt).toLocaleDateString("es-AR")}</td>
                    <td className="px-4 py-3">
                      <select
                        aria-label={`Rol de ${user.email}`}
                        value={role}
                        // Un admin no se quita el rol a sí mismo: se quedaría afuera del panel.
                        disabled={isMe}
                        title={isMe ? "No podés cambiar tu propio rol" : undefined}
                        onChange={(e) => setPending({ user, role: e.target.value as Role })}
                        className="rounded-md border border-white/15 bg-stage px-2 py-1 disabled:opacity-50"
                      >
                        <option value="user">user</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />

      <ConfirmModal
        open={!!pending}
        title="Cambiar rol"
        message={`${pending?.user.email} pasa a tener el rol "${pending?.role}".`}
        confirmLabel="Cambiar rol"
        busy={saving}
        onConfirm={confirmRole}
        onCancel={() => setPending(null)}
      />
    </section>
  );
}
