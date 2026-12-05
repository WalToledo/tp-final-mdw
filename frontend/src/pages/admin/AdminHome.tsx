// Panel de administración (privado, solo rol admin).
// TODO: /admin/artists (Walter) y /admin/events (Francisco).
export default function AdminHome() {
  return (
    <section className="space-y-6">
      <header className="space-y-2">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">Backstage</p>
        <h1 className="font-display text-6xl uppercase">Administración</h1>
      </header>
      <p className="text-zinc-400">Próximamente: CRUD de artistas y eventos.</p>
    </section>
  );
}
