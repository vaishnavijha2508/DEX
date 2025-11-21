import { Queue } from "bullmq";
import IORedis from "ioredis";
import { Order } from "../types/order";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

export const orderQueue = new Queue("orders", { connection, prefix: process.env.BULLMQ_PREFIX });

export async function enqueueOrder(order: Order): Promise<void> {
  await orderQueue.add(
    "execute-order",
    order,
    {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: true,
      removeOnFail: false,
    }
  );
}
