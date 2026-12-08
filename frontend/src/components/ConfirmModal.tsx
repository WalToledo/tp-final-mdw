import { useEffect, useRef } from "react";

type Props = {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Confirmación antes de una baja. <dialog> nativo: trae foco, Esc y backdrop gratis.
export default function ConfirmModal({ open, title, message, confirmLabel = "Confirmar", busy, onConfirm, onCancel }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (open && !dialog?.open) dialog?.showModal();
    if (!open && dialog?.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onCancel={onCancel}
      className="confirm-dialog"
    >
      <h2 className="section-title">{title}</h2>
      <p className="mt-3 text-muted">{message}</p>
      <div className="form-actions mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="btn"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="btn btn-primary"
        >
          {busy ? "Procesando…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
