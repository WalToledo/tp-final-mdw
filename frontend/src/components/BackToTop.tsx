import { useEffect, useState } from "react";

// Aparece cuando el hero ya quedó atrás y lleva de nuevo al principio de la página.
export default function BackToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 600);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <button
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      data-visible={visible}
      // Oculto no se puede enfocar ni clickear.
      inert={!visible}
      onClick={() => window.scrollTo({ top: 0 })}
      className="back-to-top"
    >
      <svg aria-hidden="true" viewBox="0 0 16 16" className="size-5">
        <path d="M8 14V3M3 7.5 8 2.5 13 7.5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    </button>
  );
}
