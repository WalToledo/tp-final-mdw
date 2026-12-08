import { Link } from "react-router";

// Panel de administración (privado, solo rol admin).
export default function AdminHome() {
  return (
    <section className="space-y-6">
      <header className="page-heading">
        <h1 className="admin-title">Administración</h1>
      </header>
      <nav className="max-w-3xl divide-y divide-line border-b border-line">
        <Link
          to="/admin/artists"
          className="admin-link"
        >
          <p className="text-xl font-bold">Artistas</p>
          <p className="text-sm text-muted">Nombre, género y fotos.</p>
        </Link>
        <Link
          to="/admin/events"
          className="admin-link"
        >
          <p className="text-xl font-bold">Recitales</p>
          <p className="text-sm text-muted">Fechas, precios y disponibilidad.</p>
        </Link>
        <Link
          to="/admin/users"
          className="admin-link"
        >
          <p className="text-xl font-bold">Usuarios</p>
          <p className="text-sm text-muted">Búsqueda por email y cambio de rol.</p>
        </Link>
      </nav>
    </section>
  );
}
