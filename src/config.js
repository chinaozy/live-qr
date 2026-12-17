export function clampInt(val, fallback, min, max) {
  if (val === null || val === undefined || val === '') return fallback;
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(n)));
}

export function parseBool(val, fallback = false) {
  if (val === null || val === undefined || val === '') return fallback;
  if (typeof val === 'boolean') return val;
  const s = String(val).trim().toLowerCase();
  if (s === '1' || s === 'true' || s === 'yes' || s === 'on') return true;
  if (s === '0' || s === 'false' || s === 'no' || s === 'off') return false;
  return fallback;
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

export function buildServerConfig(env = {}) {
  const host = String(env.HOST ?? '0.0.0.0').trim() || '0.0.0.0';
  const port = clampInt(env.PORT, 8787, 0, 65535);
  let stateFile = './data/state.json';
  if (env.STATE_FILE !== undefined) {
    const raw = String(env.STATE_FILE).trim();
    const lower = raw.toLowerCase();
    stateFile = !raw || lower === 'none' || lower === 'memory' ? '' : raw;
  }
  return {
    host,
    port,
    stateFile,
    trustProxy: parseBool(env.TRUST_PROXY, false),
  };
}
