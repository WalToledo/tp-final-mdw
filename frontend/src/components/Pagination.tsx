type Props = {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
};

const buttonClass =
  "btn btn-compact";

// Anterior / siguiente con el número de página. Con una sola página no se muestra.
export default function Pagination({ page, totalPages, onChange }: Props) {
  if (totalPages <= 1) return null;

  return (
    <nav aria-label="Paginación" className="pagination">
      <button type="button" className={buttonClass} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        ← Anterior
      </button>
      <span className="text-center text-sm whitespace-nowrap text-muted" aria-current="page">
        Página <span className="font-bold text-ink">{page}</span> de {totalPages}
      </span>
      <button type="button" className={buttonClass} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Siguiente →
      </button>
    </nav>
  );
}
