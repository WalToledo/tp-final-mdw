// Crea (o promueve) el usuario admin de prueba: npm run seed:admin
// Las credenciales salen de ADMIN_EMAIL, ADMIN_PASSWORD y ADMIN_NAME; nunca se escriben en el código.
import mongoose from "mongoose";
import { getAuth } from "../lib/auth.js";

const { ADMIN_EMAIL: email, ADMIN_PASSWORD: password, ADMIN_NAME: name = "Administrador" } = process.env;
if (!email || !password) {
  console.error("Faltan ADMIN_EMAIL y/o ADMIN_PASSWORD. Revisá backend/.env.example.");
  process.exit(1);
}

const auth = await getAuth();
const users = mongoose.connection.db!.collection("user");

if (!(await users.findOne({ email }))) {
  await auth.api.signUpEmail({ body: { email, password, name } });
  console.log(`Usuario creado: ${email}`);
}
// El plugin admin solo deja cambiar roles a otro admin, así que el primero se promueve directo en la base.
await users.updateOne({ email }, { $set: { role: "admin" } });
console.log(`${email} ahora tiene rol admin.`);

await mongoose.disconnect();
