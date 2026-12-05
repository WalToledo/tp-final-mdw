import { Route, Routes } from "react-router";
import Layout from "./components/Layout";
import AdminHome from "./pages/admin/AdminHome";
import Artists from "./pages/Artists";
import Home from "./pages/Home";
import Login from "./pages/Login";
import NotFound from "./pages/NotFound";
import Register from "./pages/Register";

// Mapa de rutas. Ver docs/design.md, sección "Rutas del frontend".
// TODO (sábado): envolver /admin en un guard (sin sesión → /login, rol user → sin acceso).
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Públicas */}
        <Route index element={<Home />} />
        <Route path="artists" element={<Artists />} />
        <Route path="login" element={<Login />} />
        <Route path="register" element={<Register />} />

        {/* Privadas (solo admin) */}
        <Route path="admin" element={<AdminHome />} />

        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
