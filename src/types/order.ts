// src/types/order.ts
export type OrderStatus =
  | "pending"
  | "routing"
  | "building"
  | "submitted"
  | "confirmed"
  | "failed";

export interface Order {
  id: string;
  userId?: string | null;
  tokenIn: string;
  tokenOut: string;
  amount: number;
  slippage?: number;
  status: OrderStatus;
  attempts?: number;
  selectedDex?: string | null;
  executedPrice?: number | null;
  txHash?: string | null;
  error?: string | null;
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
}
