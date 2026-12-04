import { useGetHealthQuery } from "../app/api";

// Vista pública: cartelera de próximos eventos (modelo events, integrante B).
export default function Home() {
  const { data, isLoading, isError } = useGetHealthQuery();

  return (
    <section className="space-y-4">
      <h1 className="text-3xl font-bold">Cartelera</h1>
      <p className="text-zinc-400">Próximamente: listado público de eventos.</p>

      {/* Indicador temporal para verificar el deploy (frontend → /api → backend → Atlas). */}
      <p className="text-sm text-zinc-500">
        Estado de la API:{" "}
        {isLoading ? "consultando…" : isError ? "sin conexión" : `${data?.status} (base: ${data?.db})`}
      </p>
    </section>
  );
}
