// src/server.ts
import fastify from "./fastify";
import { migrate } from "./db";
import { worker } from "./queue/worker";

const PORT = Number(process.env.PORT || 3000);

async function start() {
  try {
    // run simple migration (creates table if not exists)
    await migrate();
    // start worker (import ensures worker created)
    // worker is already constructed by import above; nothing to do
    await fastify.listen({ port: PORT });
    console.log(`Server listening on port ${PORT}`);
  } catch (err) {
    console.error("Failed to start", err);
    process.exit(1);
  }
}

start();
