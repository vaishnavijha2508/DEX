import { Worker, Job } from "bullmq";
import IORedis from "ioredis";
import { processOrderJob } from "../services/orderServices";
import { Order } from "../types/order";
import TokenBucket from "../utils/rateLimiter";

const connection = new IORedis(process.env.REDIS_URL || "redis://localhost:6379", {
  maxRetriesPerRequest: null,
});

const concurrency = Math.min(Number(process.env.WORKER_CONCURRENCY || 10), 10);

const bucket = new TokenBucket(100, 60_000); 

export const worker = new Worker<Order>(
  "orders",
  async (job: Job<Order>) => {
    await bucket.removeToken();
    await processOrderJob(job.data);
  },
  { connection, concurrency }
);

worker.on("completed", (job) => {
  console.log("Job completed:", job.id);
});
worker.on("failed", (job, err) => {
  console.error("Job failed:", job?.id, err?.message ?? err);
});