import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { dropTestDatabase, runInBackend } from "./db";
import { e2eSlot } from "./env";

// Base limpia + seed completo (admin, user, artistas y recitales) con contraseñas al azar.
// Las credenciales quedan en e2e/.auth/ (ignorado por git) y las lee e2e/fixtures.ts.
export default function globalSetup() {
  const { slot, credentialsFile } = e2eSlot();
  const credentials = {
    admin: { email: `admin-${slot}@e2e.test`, password: `${randomBytes(12).toString("base64url")}Aa1`, name: "Admin E2E" },
    user: { email: `user-${slot}@e2e.test`, password: `${randomBytes(12).toString("base64url")}Aa1`, name: "Usuario E2E" },
  };

  dropTestDatabase();
  runInBackend("npm", ["run", "seed"], {
    ADMIN_EMAIL: credentials.admin.email,
    ADMIN_PASSWORD: credentials.admin.password,
    ADMIN_NAME: credentials.admin.name,
    USER_EMAIL: credentials.user.email,
    USER_PASSWORD: credentials.user.password,
    USER_NAME: credentials.user.name,
  });

  mkdirSync(path.dirname(credentialsFile), { recursive: true });
  writeFileSync(credentialsFile, JSON.stringify(credentials, null, 2));
}
