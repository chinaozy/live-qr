export function clampInt(val, fallback, min, max) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function buildConfig(env = {}) {
  return {
    secret: String(env.SECRET ?? '').trim(),
    maxTextLen: clampInt(env.MAX_TEXT_LENGTH, 2000, 1, 2300),
    maxViewers: clampInt(env.MAX_VIEWERS, 50, 1, 500),
    pushPerSec: clampInt(env.PUSH_RATE_LIMIT, 5, 1, 100),
    pollPerMin: clampInt(env.POLL_RATE_LIMIT, 300, 10, 5000),
    authFailPerMin: clampInt(env.AUTH_FAIL_LIMIT, 30, 1, 1000),
  };
}
