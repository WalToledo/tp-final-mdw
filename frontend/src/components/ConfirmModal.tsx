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
      className="m-auto max-w-md rounded-2xl border border-white/10 bg-stage p-6 text-zinc-100 backdrop:bg-black/70"
    >
      <h2 className="font-display text-3xl uppercase">{title}</h2>
      <p className="mt-3 text-zinc-300">{message}</p>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-full border border-white/20 px-4 py-2 text-sm uppercase tracking-widest text-zinc-300 hover:border-white"
        >
          Cancelar
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="rounded-full bg-neon px-4 py-2 text-sm font-bold uppercase tracking-widest text-white hover:brightness-110 disabled:opacity-50"
        >
          {busy ? "Procesando…" : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
