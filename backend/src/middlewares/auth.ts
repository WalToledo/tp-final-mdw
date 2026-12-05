import type { NextFunction, Request, Response } from "express";
import { fromNodeHeaders } from "better-auth/node";
import { getAuth, type Auth } from "../lib/auth.js";
import { HttpError } from "../utils/httpError.js";

export type SessionData = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

declare global {
  namespace Express {
    interface Request {
      user?: SessionData["user"];
      session?: SessionData["session"];
    }
  }
}

// Carga la sesión si existe, sin exigirla (para rutas públicas con comportamiento extra para admin).
export async function loadSession(req: Request) {
  const auth = await getAuth();
  const data = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  req.user = data?.user;
  req.session = data?.session;
  return data;
}

export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!(await loadSession(req))) throw new HttpError(401, "Tenés que iniciar sesión");
  next();
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  await requireAuth(req, res, () => {});
  if (req.user?.role !== "admin") throw new HttpError(403, "No tenés permisos de administrador");
  next();
}
