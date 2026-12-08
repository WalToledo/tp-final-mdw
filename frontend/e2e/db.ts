import { spawnSync } from "node:child_process";
import { e2eSlot } from "./env";

// Corre un comando en backend/ con la base de tests. Falla fuerte si sale con error.
export function runInBackend(command: string, args: string[], extraEnv: Record<string, string> = {}) {
  const { backendDir, serverEnv } = e2eSlot();
  const result = spawnSync(command, args, {
    cwd: backendDir,
    env: { ...process.env, ...serverEnv, ...extraEnv },
    encoding: "utf8",
  });
  if (result.status !== 0) {
    throw new Error(`Falló "${command} ${args.join(" ")}":\n${result.stdout}\n${result.stderr}`);
  }
  return result.stdout;
}

// Borra la base de tests entera. Se niega si el nombre no es de tests, por las dudas.
export function dropTestDatabase() {
  const { dbName } = e2eSlot();
  if (!dbName.startsWith("recitales-e2e")) throw new Error(`Base inesperada: ${dbName}`);
  runInBackend("node", [
    "-e",
    `const m = require("mongoose");
     (async () => {
       await m.connect(process.env.MONGODB_URI);
       if (m.connection.db.databaseName !== ${JSON.stringify(dbName)}) throw new Error("base equivocada");
       await m.connection.db.dropDatabase();
       await m.disconnect();
     })().catch((e) => { console.error(e); process.exit(1); });`,
  ]);
}
