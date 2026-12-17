import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * In-memory storage adapter matching Cloudflare Durable Object `ctx.storage` get/put semantics.
 */
export function createMemoryStorage() {
  const map = new Map();
  return {
    async get(key) {
      const val = map.get(key);
      return val === undefined ? undefined : structuredClone(val);
    },
    async put(key, val) {
      map.set(key, structuredClone(val));
    },
  };
}

/**
 * File-backed JSON storage adapter with serialized atomic writes (`tmp` + `rename`).
 */
export function createFileStorage(filePath) {
  const resolvedPath = path.resolve(filePath);
  let cache = null;
  let writeQueue = Promise.resolve();
  let tmpCounter = 0;

  async function loadStore() {
    if (cache !== null) return cache;
    try {
      const raw = await fs.readFile(resolvedPath, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        cache = parsed;
      } else {
        console.warn(`[storage] 状态文件格式无效，已忽略: ${resolvedPath}`);
        cache = {};
      }
    } catch (err) {
      if (err && err.code !== 'ENOENT') {
        console.warn(`[storage] 读取状态文件失败，已降级为空状态 (${resolvedPath}):`, err.message);
      }
      cache = {};
    }
    return cache;
  }

  return {
    async get(key) {
      await writeQueue;
      const store = await loadStore();
      const val = store[key];
      return val === undefined ? undefined : structuredClone(val);
    },
    put(key, val) {
      const cloned = structuredClone(val);
      const task = writeQueue.then(async () => {
        const store = await loadStore();
        store[key] = cloned;
        await fs.mkdir(path.dirname(resolvedPath), { recursive: true });
        tmpCounter += 1;
        const tmpPath = `${resolvedPath}.${process.pid}.${tmpCounter}.tmp`;
        try {
          await fs.writeFile(tmpPath, JSON.stringify(store), 'utf8');
          await fs.rename(tmpPath, resolvedPath);
        } catch (err) {
          await fs.unlink(tmpPath).catch(() => {});
          throw err;
        }
      });
      // Keep the queue alive even if a write fails so subsequent writes still serialize.
      writeQueue = task.catch(() => {});
      return task;
    },
  };
}
