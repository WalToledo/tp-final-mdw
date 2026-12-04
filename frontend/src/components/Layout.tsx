import { NavLink, Outlet } from "react-router";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  isActive ? "font-semibold text-white" : "text-zinc-400 hover:text-white";

export default function Layout() {
  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800">
        <nav className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-4">
          <NavLink to="/" className="mr-auto text-lg font-bold text-white">
            Recitales
          </NavLink>
          <NavLink to="/" end className={linkClass}>
            Cartelera
          </NavLink>
          <NavLink to="/artists" className={linkClass}>
            Artistas
          </NavLink>
          <NavLink to="/admin" className={linkClass}>
            Admin
          </NavLink>
          <NavLink to="/login" className={linkClass}>
            Ingresar
          </NavLink>
        </nav>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
