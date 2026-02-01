const store = new Map<string, { count: number; resetAt: number }>();
const WINDOW_MS = 24 * 60 * 60 * 1000; // 24h
const MAX_REQUESTS = parseInt(process.env.DAILY_MESSAGE_CAP_FREE ?? "10", 10);

export function checkRateLimit(userId: string, isPaid: boolean): { ok: boolean; remaining: number } {
  if (isPaid) return { ok: true, remaining: 999 };
  const now = Date.now();
  const entry = store.get(userId);
  if (!entry) {
    store.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, remaining: MAX_REQUESTS - 1 };
  }
  if (now > entry.resetAt) {
    store.set(userId, { count: 1, resetAt: now + WINDOW_MS });
    return { ok: true, remaining: MAX_REQUESTS - 1 };
  }
  if (entry.count >= MAX_REQUESTS) {
    return { ok: false, remaining: 0 };
  }
  entry.count += 1;
  return { ok: true, remaining: MAX_REQUESTS - entry.count };
}
