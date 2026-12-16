export interface CacheRequestOptions {
  forceRefresh?: boolean;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export function createPublicCache<T>(
  ttl: number,
  maxEntries = 100
) {
  const entries =
    new Map<string, CacheEntry<T>>();

  const pending =
    new Map<string, Promise<T>>();

  let generation = 0;

  function getCached(key: string):
    CacheEntry<T> | undefined {

    const entry = entries.get(key);

    if (!entry) return undefined;

    if (Date.now() >= entry.expiresAt) {
      entries.delete(key);
      return undefined;
    }

    return entry;
  }

  function invalidate() {
    generation += 1;
    entries.clear();
    pending.clear();
  }

  function store(key: string, data: T) {

    for (const [entryKey, entry] of entries) {
      if (Date.now() >= entry.expiresAt) {
        entries.delete(entryKey);
      }
    }

    entries.delete(key);

    if (entries.size >= maxEntries) {
      const oldestKey =
        entries.keys().next().value;

      if (oldestKey !== undefined) {
        entries.delete(oldestKey);
      }
    }

    entries.set(key, {
      data,
      expiresAt: Date.now() + ttl,
    });
  }

  async function get(
    key: string,
    loader: () => Promise<T>,
    options: CacheRequestOptions = {}
  ): Promise<T> {

    const { forceRefresh = false } = options;

    const existingRequest = pending.get(key);

    if (existingRequest) {
      return existingRequest;
    }

    if (!forceRefresh) {
      const cached = getCached(key);

      if (cached !== undefined) {
        return cached.data;
      }
    }

    const requestGeneration = generation;

    const request = Promise.resolve()
      .then(loader)
      .then((data) => {

        if (requestGeneration !== generation) {
          return get(key, loader);
        }

        store(key, data);

        return data;
      });

    pending.set(key, request);

    try {
      return await request;
    } finally {
      if (pending.get(key) === request) {
        pending.delete(key);
      }
    }
  }

  return {
    get,
    invalidate,
  };
}