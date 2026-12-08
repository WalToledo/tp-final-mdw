import { Route, Routes } from "react-router";
import Layout from "./components/Layout";
import AdminArtists from "./pages/admin/AdminArtists";
import AdminEvents from "./pages/admin/AdminEvents";
import AdminHome from "./pages/admin/AdminHome";
import AdminUserSessions from "./pages/admin/AdminUserSessions";
import AdminUsers from "./pages/admin/AdminUsers";
import ArtistDetail from "./pages/ArtistDetail";
import Assistant from "./pages/Assistant";
import Artists from "./pages/Artists";
import EventDetail from "./pages/EventDetail";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";
import RequireAdmin from "./components/RequireAdmin";

// Mapa de rutas. Ver docs/design.md, sección "Rutas del frontend".
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Públicas */}
        <Route index element={<Home />} />
        <Route path="events/:id" element={<EventDetail />} />
        <Route path="artists" element={<Artists />} />
        <Route path="artists/:id" element={<ArtistDetail />} />
        <Route path="asistente" element={<Assistant />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Privadas (solo admin) */}
        <Route element={<RequireAdmin />}>
          <Route path="admin" element={<AdminHome />} />
          <Route path="admin/artists" element={<AdminArtists />} />
          <Route path="admin/events" element={<AdminEvents />} />
          <Route path="admin/users" element={<AdminUsers />} />
          <Route path="admin/users/:id/sessions" element={<AdminUserSessions />} />
        </Route>

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
