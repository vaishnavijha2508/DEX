export function exponentialBackoff(attempt: number, base = 1000) {
  return base * Math.pow(2, Math.max(0, attempt - 1));
}
