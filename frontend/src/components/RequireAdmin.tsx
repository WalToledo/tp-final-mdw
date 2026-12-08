import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useGetMeQuery } from "../app/api";

// Guard de las rutas /admin (RQ-FE-7): sin sesión → /login (y vuelve después de ingresar);
// con rol user → aviso de acceso denegado. El backend igual responde 401/403 en cada escritura.
export default function RequireAdmin() {
  const { data, isLoading, isError } = useGetMeQuery();
  const location = useLocation();

  if (isLoading) return <p role="status" className="loading-state">Verificando sesión…</p>;

  // Tras un 401, RTK Query conserva el último usuario en `data`: el error manda.
  const user = isError ? undefined : data?.user;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (user.role !== "admin") {
    return (
      <section className="empty-state mx-auto max-w-2xl py-14 sm:py-20">
        <p className="font-display text-7xl leading-none text-pink sm:text-9xl">403</p>
        <h1 className="section-title text-ink">Sin acceso al backstage</h1>
        <p className="mx-auto max-w-sm text-muted">El panel de administración es solo para cuentas con rol admin.</p>
        <Link to="/" className="btn mt-4">
          Volver a la cartelera
        </Link>
      </section>
    );
  }

  return <Outlet />;
}
