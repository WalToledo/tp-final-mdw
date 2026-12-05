import { useGetHealthQuery } from "../app/api";

// Vista pública: cartelera de próximos eventos (modelo events, Francisco).
export default function Home() {
  const { data, isLoading, isError } = useGetHealthQuery();

  return (
    <section className="space-y-12">
      <header className="space-y-4">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">En vivo · Próximas fechas</p>
        <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">
          La <span className="text-neon">cartelera</span>
          <br />
          de la ciudad
        </h1>
        <p className="max-w-xl text-lg text-zinc-400">
          Recitales, festivales y shows. Elegí fecha, mirá quién toca y no te pierdas ninguno.
        </p>
      </header>

      <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
        <p className="font-display text-3xl uppercase text-zinc-300">Próximamente</p>
        <p className="mt-2 text-zinc-500">Acá van a aparecer los próximos eventos.</p>
      </div>

      {/* Indicador temporal para verificar el deploy (frontend → /api → backend → Atlas). */}
      <p className="text-xs text-zinc-600">
        Estado de la API:{" "}
        {isLoading ? "consultando…" : isError ? "sin conexión" : `${data?.status} (base: ${data?.db})`}
      </p>
    </section>
  );
}
