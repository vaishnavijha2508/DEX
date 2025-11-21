# DEX Order Execution Engine (Mock)

- **Order type**: Market Order — immediate execution at best DEX quote.
- **Stack**: Node.js + TypeScript, Fastify + fastify-websocket, BullMQ + Redis, Postgres.
- **How it works**: POST `/api/orders/execute` → returns `orderId`. Client connects to `ws://HOST:PORT/ws?orderId=<orderId>` to receive lifecycle events: `pending` -> `routing` -> `building` -> `submitted` -> `confirmed` (or `failed`).
- **To run**:
  1. `docker-compose up -d`
  2. `npm install`
  3. `npm run dev`
- **Extendability**: Add a price watcher service to support Limit Orders, and a launch detection hook for Sniper Orders; both reuse the same routing & execution pipeline.

