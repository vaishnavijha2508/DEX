import { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { v4 as uuidv4 } from "uuid";
import WebSocket from "ws";

import { enqueueOrder } from "../queue";
import { saveOrder } from "../services/orderServices";
import wsManager from "../ws/wsManager";
import { Order } from "../types/order";

interface ExecuteOrderBody {
  tokenIn: string;
  tokenOut: string;
  amount: number | string;
  slippage?: number | string;
  userId?: string;
}

export default async function orderRoutes(fastify: FastifyInstance) {
  fastify.post("/api/orders/execute", async (request: FastifyRequest, reply: FastifyReply) => {
    const body = request.body as ExecuteOrderBody;
    const { tokenIn, tokenOut, amount, slippage = 0.01, userId } = body || {};

    if (!tokenIn || !tokenOut || !amount) {
      return reply.status(400).send({ error: "invalid payload" });
    }

    const id = uuidv4();
    const order: Order = {
      id,
      userId: userId ?? null,
      tokenIn,
      tokenOut,
      amount: Number(amount),
      slippage: Number(slippage),
      status: "pending",
    };

    await saveOrder(order);
    await enqueueOrder(order);

    wsManager.emit(id, { status: "pending", orderId: id });

    const rawReq = (request as any).raw;
    const rawRes = (reply as any).raw;
    if (!rawReq || !rawRes || !rawReq.socket) {
      return reply.send({ orderId: id });
    }

    const upgradeHeader = (rawReq.headers && rawReq.headers.upgrade) || "";
    if (typeof upgradeHeader !== "string" || upgradeHeader.toLowerCase() !== "websocket") {
      return reply
        .status(400)
        .send({ error: "Client must request WebSocket upgrade on this POST (Upgrade: websocket)" });
    }

    if (typeof (reply as any).hijack === "function") {
      try {
        (reply as any).hijack();
      } catch {
      }
    }

    rawRes.writeHead(101, {
      Connection: "Upgrade",
      Upgrade: "websocket",
    });

    const wsServer = new WebSocket.Server({ noServer: true });

    wsServer.handleUpgrade(rawReq as any, rawReq.socket as any, Buffer.alloc(0), (ws: WebSocket) => {
      wsManager.bind(id, ws);

      try {
        ws.send(JSON.stringify({ status: "pending", orderId: id }));
      } catch (err) {
        fastify.log.error(`Failed to send initial pending message for order ${id}: ${String(err)}`);
      }

      ws.on("message", (msg) => {
        fastify.log.info(`WS (same-conn) received message for order ${id}: ${String(msg)}`);
      });

      ws.on("close", (code, reason) => {
        fastify.log.info(`WS (same-conn) closed for order ${id} code=${code} reason=${String(reason)}`);
      });
    });
    return;
  });
}
