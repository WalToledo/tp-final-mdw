import { NavLink, Outlet, useNavigate } from "react-router";
import { api, useGetMeQuery } from "../app/api";
import { useAppDispatch } from "../app/hooks";
import { authClient } from "../features/auth/authClient";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium uppercase tracking-widest transition-colors ${
    isActive ? "text-amber" : "text-zinc-400 hover:text-white"
  }`;

export default function Layout() {
  const { data, isLoading, isError } = useGetMeQuery();
  // Tras cerrar sesión, RTK Query conserva el último usuario en `data`: el 401 manda.
  const me = isError ? undefined : data;
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const logout = async () => {
    await authClient.signOut();
    dispatch(api.util.invalidateTags(["Session"]));
    navigate("/");
  };

  return (
    <div className="flex min-h-screen flex-col text-zinc-100">
      <header className="sticky top-0 z-10 border-b border-white/10 bg-stage/80 backdrop-blur">
        <nav className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-4">
          <NavLink to="/" className="mr-auto font-display text-3xl uppercase leading-none tracking-wide">
            Recita<span className="text-neon">les</span>
          </NavLink>
          <NavLink to="/" end className={linkClass}>
            Cartelera
          </NavLink>
          <NavLink to="/artists" className={linkClass}>
            Artistas
          </NavLink>
          {/* Mientras se consulta la sesión no se muestra nada, para no parpadear "Ingresar". */}
          {!isLoading &&
            (me ? (
              <>
                {me.user.role === "admin" && (
                  <NavLink to="/admin" className={linkClass}>
                    Admin
                  </NavLink>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full border border-white/20 px-4 py-1.5 text-sm font-medium uppercase tracking-widest text-zinc-300 transition-colors hover:border-neon hover:text-neon"
                >
                  Cerrar sesión
                </button>
              </>
            ) : (
              <NavLink
                to="/login"
                className="rounded-full bg-neon px-4 py-1.5 text-sm font-bold uppercase tracking-widest text-white shadow-[0_0_20px_rgb(255_46_136/0.5)] transition hover:brightness-110"
              >
                Ingresar
              </NavLink>
            ))}
        </nav>
      </header>
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10">
        <Outlet />
      </main>
      <footer className="border-t border-white/10 py-6 text-center text-xs uppercase tracking-widest text-zinc-500">
        Recitales · TP Final MDW 2026
      </footer>
    </div>
  );
}
