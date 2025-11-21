import pool from "../db";
import mockDexRouter from "./mocDEXrouter";
import wsManager from "../ws/wsManager";
import { info, error as logError } from "../logs/logger";
import { Order } from "../types/order";

export async function saveOrder(order: Order): Promise<void> {
  const sql = `
    INSERT INTO orders (id, user_id, token_in, token_out, amount, slippage, status, created_at, updated_at)
    VALUES ($1,$2,$3,$4,$5,$6,$7, now(), now())
    ON CONFLICT (id) DO NOTHING;
  `;
  await pool.query(sql, [
    order.id,
    order.userId ?? null,
    order.tokenIn,
    order.tokenOut,
    order.amount,
    order.slippage ?? 0.01,
    order.status,
  ]);
}

function toSnakeCase(key: string) {
  return key.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
}

export async function updateOrderInDB(id: string, patch: Partial<Order> & Record<string, any>) {
  const forbidden = new Set(["id", "createdAt", "updatedAt"]);
  const keys = Object.keys(patch).filter((k) => !forbidden.has(k));
  if (keys.length === 0) return;
  const assignments: string[] = [];
  const values: any[] = [];
  keys.forEach((k, i) => {
    assignments.push(`"${toSnakeCase(k)}" = $${i + 1}`);
    values.push((patch as any)[k]);
  });
  assignments.push(`updated_at = now()`);
  const sql = `UPDATE orders SET ${assignments.join(", ")} WHERE id = $${values.length + 1}`;
  values.push(id);
  await pool.query(sql, values);
}

export async function processOrderJob(order: Order) {
  const orderId = order.id;
  try {
    await updateOrderInDB(orderId, { status: "routing" });
    wsManager.emit(orderId, { status: "routing" });
    const [r, m] = await Promise.all([
      mockDexRouter.getRaydiumQuote(order.tokenIn, order.tokenOut, order.amount),
      mockDexRouter.getMeteoraQuote(order.tokenIn, order.tokenOut, order.amount),
    ]);

    const selected = r.price <= m.price ? r : m;

    info({ time: new Date().toISOString(), orderId, event: "routing_decision", raydium: r.price, meteora: m.price, selected: selected.dex });

    await updateOrderInDB(orderId, { status: "building", selectedDex: selected.dex });
    wsManager.emit(orderId, { status: "building", selectedDex: selected.dex, quotes: { raydium: r, meteora: m } });
    await updateOrderInDB(orderId, { status: "submitted" });
    wsManager.emit(orderId, { status: "submitted" });

    const exec = await mockDexRouter.executeSwap(selected.dex, order);

    await updateOrderInDB(orderId, { status: "confirmed", executedPrice: exec.executedPrice, txHash: exec.txHash });
    wsManager.emit(orderId, { status: "confirmed", txHash: exec.txHash, executedPrice: exec.executedPrice });

    info({ time: new Date().toISOString(), orderId, event: "confirmed", txHash: exec.txHash });
  } catch (err: any) {
    const attempts = (order.attempts ?? 0) + 1;
    logError({ time: new Date().toISOString(), orderId, event: "error", message: err?.message ?? err, attempts });
    await updateOrderInDB(orderId, { status: "failed", error: (err && err.message) ? err.message : String(err), attempts });
    wsManager.emit(orderId, { status: "failed", error: err?.message ?? String(err), attempts });
    throw err; 
  }
}