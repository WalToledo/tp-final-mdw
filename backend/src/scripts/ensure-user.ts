import mongoose from "mongoose";
import { type Auth, passwordProblem } from "../lib/auth.js";

// Crea el usuario o, si ya existe, le pone la contraseña de .env: así el seed deja las credenciales de prueba al día.
export async function ensureUser(auth: Auth, email: string, password: string, name: string) {
  const problem = password.length < 8 ? "La contraseña debe tener al menos 8 caracteres" : passwordProblem(password);
  if (problem) throw new Error(`${email}: ${problem}`);

  const db = mongoose.connection.db!;
  const user = await db.collection("user").findOne({ email });
  if (!user) {
    await auth.api.signUpEmail({ body: { email, password, name } });
    console.log(`Usuario creado: ${email}`);
    return;
  }
  const hash = await (await auth.$context).password.hash(password);
  const { matchedCount } = await db
    .collection("account")
    .updateOne({ userId: user._id, providerId: "credential" }, { $set: { password: hash } });
  if (!matchedCount) throw new Error(`${email} existe pero no tiene cuenta con contraseña.`);
  console.log(`Contraseña de ${email} actualizada desde .env.`);
}
