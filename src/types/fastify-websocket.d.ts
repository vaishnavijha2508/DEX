// src/types/fastify-websocket.d.ts
declare module "fastify-websocket" {
  import { FastifyPluginCallback } from "fastify";
  import { WebSocket } from "ws";

  export interface FastifyWebsocketOptions {
    options?: {
      maxPayload?: number;
      // other ws options if you need them
    };
  }

  const fastifyWebsocket: FastifyPluginCallback<FastifyWebsocketOptions>;
  export default fastifyWebsocket;
}
