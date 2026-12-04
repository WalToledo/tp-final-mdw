// Panel de administración (privado, solo rol admin).
// TODO: /admin/artists (integrante A) y /admin/events (integrante B).
export default function AdminHome() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Administración</h1>
      <p className="text-zinc-400">Próximamente: CRUD de artistas y eventos.</p>
    </section>
  );
}
