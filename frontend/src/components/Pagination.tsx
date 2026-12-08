type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

const buttonClass =
  "rounded-full border border-white/15 px-4 py-2 text-xs font-bold uppercase tracking-widest transition hover:border-neon disabled:pointer-events-none disabled:opacity-30";

// Anterior / siguiente con el número de página. Con una sola página no se muestra.
export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginación" className="flex items-center justify-center gap-4">
      <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Anterior
      </button>
      <span className="text-sm text-zinc-400" aria-current="page">
        Página <span className="font-bold text-white">{page}</span> de {totalPages}
      </span>
      <button type="button" className={buttonClass} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Siguiente →
      </button>
    </nav>
  );
}
