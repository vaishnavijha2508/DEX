// src/services/orderRepo.ts

import { Pool } from "pg";
import { Order } from "../types/order";

// DB connection
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://dev:dev@localhost:5432/orders",
});

// helper: camelCase -> snake_case
function toSnakeCase(key: string): string {
  return key.replace(/[A-Z]/g, (m) => "_" + m.toLowerCase());
}

// helper: map DB row (snake_case) to Order (camelCase)
function rowToOrder(row: any): Order {
  if (!row) return null as any;

  return {
    id: row.id,
    userId: row.user_id ?? null,
    tokenIn: row.token_in,
    tokenOut: row.token_out,
    amount: Number(row.amount),
    slippage: row.slippage != null ? Number(row.slippage) : undefined,
    status: row.status,
    attempts: row.attempts != null ? Number(row.attempts) : undefined,
    selectedDex: row.selected_dex ?? null,
    executedPrice: row.executed_price != null ? Number(row.executed_price) : null,
    txHash: row.tx_hash ?? null,
    error: row.error ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function saveOrder(order: Order): Promise<void> {
  const query = `
    INSERT INTO orders 
      (id, user_id, token_in, token_out, amount, slippage, status, created_at, updated_at)
    VALUES 
      ($1,$2,$3,$4,$5,$6,$7, now(), now())
    ON CONFLICT (id) DO NOTHING;
  `;

  await pool.query(query, [
    order.id,
    order.userId || null,
    order.tokenIn,
    order.tokenOut,
    order.amount,
    order.slippage ?? 0.01,
    order.status,
  ]);
}

/**
 * updateOrder:
 * - accepts a patch in camelCase (Partial<Order>)
 * - converts keys to snake_case for DB columns
 */
export async function updateOrder(
  id: string,
  patch: Partial<Order> & Record<string, any>
): Promise<void> {
  // Remove fields that should never be directly patched or that we handle separately
  const forbidden = new Set(["id", "createdAt", "updatedAt"]);
  const keys = Object.keys(patch).filter((k) => !forbidden.has(k));
  if (keys.length === 0) return;

  // Build SET clause using snake_case column names
  const assignments: string[] = [];
  const values: any[] = [];
  keys.forEach((k, i) => {
    const col = toSnakeCase(k);
    assignments.push(`"${col}" = $${i + 1}`);
    values.push((patch as any)[k]);
  });

  // updated_at
  assignments.push(`updated_at = now()`);

  const sql = `UPDATE orders SET ${assignments.join(", ")} WHERE id = $${values.length + 1}`;
  values.push(id);

  await pool.query(sql, values);
}

export async function getOrder(id: string): Promise<Order | null> {
  const res = await pool.query(`SELECT * FROM orders WHERE id = $1 LIMIT 1`, [id]);
  if (res.rowCount === 0) return null;
  return rowToOrder(res.rows[0]);
}

export async function listOrders(limit = 50, offset = 0) {
  const res = await pool.query(
    `SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return res.rows.map(rowToOrder);
}
