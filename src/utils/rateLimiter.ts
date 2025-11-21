export default class TokenBucket {
  private tokens: number;
  private capacity: number;
  private refillIntervalMs: number;
  private refillAmount: number;
  private timer: NodeJS.Timeout;

  constructor(capacity: number, perMs: number) {
    this.capacity = capacity;
    this.tokens = capacity;
    this.refillIntervalMs = 1000;
    this.refillAmount = (capacity / (perMs / 1000)); 
    this.timer = setInterval(() => {
      this.tokens = Math.min(this.capacity, this.tokens + this.refillAmount);
    }, this.refillIntervalMs);
  }

  async removeToken(): Promise<void> {
    while (this.tokens < 1) {
      await new Promise((r) => setTimeout(r, 100)); 
    }
    this.tokens = this.tokens - 1;
  }

  stop() {
    clearInterval(this.timer);
  }
}
