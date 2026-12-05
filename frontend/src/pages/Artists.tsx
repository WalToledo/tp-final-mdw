// Vista pública: listado de artistas activos (modelo artists, Walter).
export default function Artists() {
  return (
    <section className="space-y-10">
      <header className="space-y-4">
        <p className="text-sm font-bold uppercase tracking-[0.3em] text-amber">Line-up</p>
        <h1 className="font-display text-6xl uppercase leading-[0.9] sm:text-8xl">Artistas</h1>
      </header>
      <div className="rounded-2xl border border-dashed border-white/15 p-10 text-center">
        <p className="font-display text-3xl uppercase text-zinc-300">Próximamente</p>
        <p className="mt-2 text-zinc-500">Acá va a aparecer el listado de artistas.</p>
      </div>
    </section>
  );
}
