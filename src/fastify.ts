import Fastify, { FastifyRequest } from "fastify";
import fastifyWebsocket from "fastify-websocket";
import orderRoutes from "./routes/orders";
import wsManager from "./ws/wsManager";
import WebSocket from "ws";

const fastify = Fastify({ logger: true });

fastify.register(fastifyWebsocket, {
  options: {
    maxPayload: 1048576,
  },
});

fastify.register(orderRoutes);

const wsHandler = (connection: { socket: WebSocket }, req: FastifyRequest) => {
  try {
    const rawUrl = req.raw.url || "";
    const query = new URLSearchParams(rawUrl.split("?")[1] || "");
    const orderId = query.get("orderId");

    if (!orderId) {
      connection.socket.send(JSON.stringify({ error: "missing orderId in query" }));
      connection.socket.close(1008, "missing orderId");
      return;
    }

    fastify.log.info(`WS connected for orderId=${orderId}`);

    wsManager.bind(orderId, connection.socket);

    connection.socket.send(JSON.stringify({ event: "connected", orderId }));

    connection.socket.on("message", (msg: WebSocket.Data) => {
      fastify.log.info(`WS message for ${orderId}: ${String(msg)}`);
    });

    connection.socket.on("close", (code: number, reason: Buffer) => {
      fastify.log.info(`WS closed for ${orderId} code=${code} reason=${String(reason)}`);
    });
  } catch (err) {
    fastify.log.error("WS handler error: " + String(err));
    try {
      connection.socket.send(JSON.stringify({ error: "internal server error" }));
      connection.socket.close(1011, "internal error");
    } catch (_) {
    }
  }
};

fastify.get("/ws", { websocket: true }, (wsHandler as any));

export default fastify;
