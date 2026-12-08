import { useState } from "react";
import { authClient } from "./authClient";

// "Ingresar con Google" (OPT-GOO). Better Auth redirige a Google y vuelve a `callbackPath`;
// si el flujo falla vuelve a /login?error=<código>, que Login muestra como mensaje.
export default function GoogleButton({ callbackPath = "/" }: { callbackPath?: string }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const signIn = async () => {
    setPending(true);
    setError(null);
    const origin = window.location.origin;
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: origin + callbackPath,
      errorCallbackURL: `${origin}/login`,
    });
    // Sin error el navegador ya se está yendo a Google.
    if (error) {
      setError(error.message ?? "No se pudo iniciar sesión con Google. Probá de nuevo.");
      setPending(false);
    }
  };

  return (
    <div className="space-y-2">
      <button type="button" onClick={signIn} disabled={pending} className="btn w-full">
        {pending ? "Redirigiendo a Google…" : "Ingresar con Google"}
      </button>
      {error && (
        <p role="alert" className="notice-error">
          {error}
        </p>
      )}
    </div>
  );
}
