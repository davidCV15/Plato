import { createApp } from "./app";
import { env } from "./config";

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`[plato-api] Escuchando en http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    console.log(`[plato-api] ${signal} recibido, cerrando servidor...`);
    server.close(() => process.exit(0));
  });
}
