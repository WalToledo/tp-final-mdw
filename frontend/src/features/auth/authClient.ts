import { createAuthClient } from "better-auth/react";

// Sin baseURL: usa el origen actual + /api/auth, que el proxy de Vite (dev) y el
// rewrite de Vercel (prod) reenvían al backend. Así la cookie de sesión es first-party.
export const authClient = createAuthClient();
