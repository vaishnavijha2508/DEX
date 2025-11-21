import { Pool } from "pg";
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgres://dev:dev@localhost:5432/orders",
});

export default pool;
export async function migrate() {
  const client = await pool.connect();
  try {
    await client.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto";`);
    await client.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        user_id text,
        token_in text NOT NULL,
        token_out text NOT NULL,
        amount numeric NOT NULL,
        slippage numeric DEFAULT 0.01,
        status text NOT NULL,
        attempts int DEFAULT 0,
        selected_dex text,
        executed_price numeric,
        tx_hash text,
        error text,
        created_at timestamptz DEFAULT now(),
        updated_at timestamptz DEFAULT now()
      );
    `);
  } finally {
    client.release();
  }
}
