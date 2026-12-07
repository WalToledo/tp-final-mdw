// Crea el usuario de prueba con rol user: npm run seed:user
// Las credenciales salen de USER_EMAIL, USER_PASSWORD y USER_NAME; nunca se escriben en el código.
import mongoose from "mongoose";
import { getAuth } from "../lib/auth.js";

const { USER_EMAIL: email, USER_PASSWORD: password, USER_NAME: name = "Usuario de prueba" } = process.env;
if (!email || !password) {
  console.error("Faltan USER_EMAIL y/o USER_PASSWORD. Revisá backend/.env.example.");
  process.exit(1);
}

const auth = await getAuth();
const users = mongoose.connection.db!.collection("user");

if (!(await users.findOne({ email }))) {
  await auth.api.signUpEmail({ body: { email, password, name } });
  console.log(`Usuario creado: ${email}`);
}
// Si alguien lo promovió a admin probando el panel, vuelve a user para que la demo de permisos (403) funcione.
await users.updateOne({ email }, { $set: { role: "user" } });
console.log(`${email} tiene rol user.`);

await mongoose.disconnect();
