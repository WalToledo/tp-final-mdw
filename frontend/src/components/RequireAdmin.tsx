import { Link, Navigate, Outlet, useLocation } from "react-router";
import { useGetMeQuery } from "../app/api";

// Guard de las rutas /admin (RQ-FE-7): sin sesión → /login (y vuelve después de ingresar);
// con rol user → aviso de acceso denegado. El backend igual responde 401/403 en cada escritura.
export default function RequireAdmin() {
  const { data, isLoading, isError } = useGetMeQuery();
  const location = useLocation();

  if (isLoading) return <p className="text-zinc-400">Verificando sesión…</p>;

  // Tras un 401, RTK Query conserva el último usuario en `data`: el error manda.
  const user = isError ? undefined : data?.user;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;

  if (user.role !== "admin") {
    return (
      <section className="space-y-6 py-10 text-center">
        <p className="font-display text-9xl text-neon">403</p>
        <h1 className="font-display text-4xl uppercase">Sin acceso al backstage</h1>
        <p className="text-zinc-400">El panel de administración es solo para cuentas con rol admin.</p>
        <Link to="/" className="inline-block text-amber hover:underline">
          Volver a la cartelera
        </Link>
      </section>
    );
  }

  return <Outlet />;
}
