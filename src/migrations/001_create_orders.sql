CREATE TABLE orders (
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

CREATE INDEX idx_orders_status ON orders(status);
