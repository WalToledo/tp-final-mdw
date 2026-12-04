import { Link } from "react-router";

export default function NotFound() {
  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Página no encontrada</h1>
      <Link to="/" className="text-indigo-400 hover:underline">
        Volver a la cartelera
      </Link>
    </section>
  );
}
