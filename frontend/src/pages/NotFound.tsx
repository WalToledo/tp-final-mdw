import { Link } from "react-router";

export default function NotFound() {
  return (
    <section className="space-y-6 py-10 text-center">
      <p className="font-display text-9xl text-neon">404</p>
      <h1 className="font-display text-4xl uppercase">Este show no existe</h1>
      <Link to="/" className="inline-block text-amber hover:underline">
        Volver a la cartelera
      </Link>
    </section>
  );
}
