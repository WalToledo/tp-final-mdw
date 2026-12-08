import { rmSync } from "node:fs";
import { dropTestDatabase } from "./db";
import { e2eSlot } from "./env";

export default function globalTeardown() {
  dropTestDatabase();
  rmSync(e2eSlot().credentialsFile, { force: true });
}
