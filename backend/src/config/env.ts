// Lectura centralizada de variables de entorno.
// En local se cargan desde .env (flag --env-file-if-exists); en Vercel, desde el panel del proyecto.

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Revisá backend/.env.example.`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 3000),
  isVercel: Boolean(process.env.VERCEL),
  // Se lee de forma diferida para que el servidor pueda arrancar y responder /api/health
  // con un error claro si la cadena de conexión no está configurada.
  mongodbUri: () => required("MONGODB_URI"),
};
