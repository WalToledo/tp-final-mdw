import { Link } from "react-router";

// Panel de administración (privado, solo rol admin).
export default function AdminHome() {
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">Backstage</p>
        <h1 className="font-display text-6xl uppercase">Administración</h1>
      </header>
      <nav className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/admin/artists"
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-neon"
        >
          <p className="font-display text-3xl uppercase">Artistas</p>
          <p className="mt-1 text-sm text-zinc-400">Alta, edición y bajas del line-up.</p>
        </Link>
        <Link
          to="/admin/events"
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-neon"
        >
          <p className="font-display text-3xl uppercase">Recitales</p>
          <p className="mt-1 text-sm text-zinc-400">Fechas, entradas y bajas de la cartelera.</p>
        </Link>
        <Link
          to="/admin/users"
          className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition hover:border-neon"
        >
          <p className="font-display text-3xl uppercase">Usuarios</p>
          <p className="mt-1 text-sm text-zinc-400">Cuentas registradas y sus roles.</p>
        </Link>
      </nav>
    </section>
  );
}
