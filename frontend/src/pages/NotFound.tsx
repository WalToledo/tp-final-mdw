import { Link } from "react-router";

export default function NotFound() {
  return (
    <section className="empty-state mx-auto max-w-2xl py-14 sm:py-20">
      <p className="font-display text-7xl leading-none text-pink sm:text-9xl">404</p>
      <h1 className="section-title text-ink">Este show no existe</h1>
      <Link to="/" className="btn mt-4">
        Volver a la cartelera
      </Link>
    </section>
  );
}
