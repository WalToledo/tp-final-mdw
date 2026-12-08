import { useEffect } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";
import { api, useGetMeQuery } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";
import Logo from "./Logo";

export default function Layout() {
  const { data, isLoading, isError } = useGetMeQuery();
  // Tras cerrar sesión, RTK Query conserva el último usuario en `data`: el 401 manda.
  const me = isError ? undefined : data;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // El router declarativo no restaura el scroll: cada página nueva arranca desde arriba.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  const logout = async () => {
    await authClient.signOut();
    dispatch(api.util.invalidateTags(["Session"]));
    navigate("/");
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="site-header">
        <nav className="site-width site-nav">
          <NavLink to="/" className="wordmark" aria-label="Recitales" onClick={() => window.scrollTo({ top: 0 })}>
            <Logo />
          </NavLink>
          <NavLink to="/" end className="nav-link">
            Cartelera
          </NavLink>
          <NavLink to="/artists" className="nav-link">
            Artistas
          </NavLink>
          <NavLink to="/asistente" className="nav-link">
            Asistente
          </NavLink>
          {/* Mientras se consulta la sesión no se muestra nada, para no parpadear "Ingresar". */}
          {!isLoading &&
            (me ? (
              <>
                {me.user.role === "admin" && (
                  <NavLink to="/admin" className="nav-link">
                    Admin
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="btn btn-compact ml-auto sm:ml-1"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className="btn btn-compact ml-auto sm:ml-1"
              >
                Ingresar
              </NavLink>
            ))}
        </nav>
      </header>
      <main className="site-width site-main flex-1 py-6 sm:py-10 lg:py-12">
        <Outlet />
      </main>
      <footer className="site-footer">
        Recitales, TP final de MDW 2026
      </footer>
    </div>
  );
}
