import { sleep } from "../utils/sleep";
import crypto from "crypto";

class MockDexRouter {
  basePrice = 1.0;

  async getRaydiumQuote(tokenIn: string, tokenOut: string, amount: number) {
    await sleep(200 + Math.random() * 150);
    const price = this.basePrice * (0.98 + Math.random() * 0.04);
    return { dex: "raydium", price, fee: 0.003, liquidity: 1000000 * Math.random() };
  }

  async getMeteoraQuote(tokenIn: string, tokenOut: string, amount: number) {
    await sleep(200 + Math.random() * 150);
    const price = this.basePrice * (0.97 + Math.random() * 0.05);
    return { dex: "meteora", price, fee: 0.002, liquidity: 1000000 * Math.random() };
  }

  async executeSwap(dex: string, order: any) {
    await sleep(400 + Math.random() * 400);
    await sleep(2000 + Math.random() * 1000);
    const txHash = "mock_tx_" + crypto.randomBytes(8).toString("hex");
    const slippage = order.slippage ?? 0.01;
    const priceFluct = 1 - Math.random() * slippage;
    const executedPrice = this.basePrice * priceFluct;
    return { txHash, executedPrice };
  }
}

export default new MockDexRouter();
