import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseEnv } from "node:util";

const backendDir = path.resolve(import.meta.dirname, "../../backend");

// Cada "slot" (E2E_SLOT=1, 2, …) tiene sus puertos, su base y su archivo de credenciales,
// para que dos corridas puedan convivir sin pisarse.
export function e2eSlot() {
  const slot = Number(process.env.E2E_SLOT ?? 1);
  const apiPort = 3100 + (slot - 1) * 100;
  const webPort = 5174 + (slot - 1) * 100;
  const dbName = slot === 1 ? "recitales-e2e" : `recitales-e2e-${slot}`;

  const envFile = path.join(backendDir, ".env");
  if (!existsSync(envFile)) throw new Error("Falta backend/.env: los tests usan su MONGODB_URI con otra base.");
  const realUri = parseEnv(readFileSync(envFile, "utf8")).MONGODB_URI;
  if (!realUri) throw new Error("backend/.env no tiene MONGODB_URI.");

  // Misma conexión, otra base: nunca la de la app.
  const mongoUri = realUri.replace(/(mongodb(?:\+srv)?:\/\/[^/]+)\/[^?]*/, `$1/${dbName}`);
  if (!mongoUri.includes(`/${dbName}`)) throw new Error("No se pudo apuntar MONGODB_URI a la base de tests.");

  const serverEnv = {
    MONGODB_URI: mongoUri,
    PORT: String(apiPort),
    BETTER_AUTH_URL: `http://localhost:${apiPort}`,
    FRONTEND_URL: `http://localhost:${webPort}`,
  };

  return {
    slot,
    apiPort,
    webPort,
    dbName,
    backendDir,
    serverEnv,
    credentialsFile: path.resolve(import.meta.dirname, `.auth/credentials-${slot}.json`),
  };
}
