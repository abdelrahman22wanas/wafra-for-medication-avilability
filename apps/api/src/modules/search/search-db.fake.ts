import type { SearchDb } from './search.repository.js';

/** In-memory SearchDb for tests, so they need no database. */
export function createFakeSearchDb(): SearchDb {
  const recent = new Map<string, any>();
  const links = new Map<string, any>();
  return {
    recentSearch: {
      upsert: async ({ where, create }: any) => { const k = `${where.deviceId_query.deviceId}|${where.deviceId_query.query}`; const row = { id: k, ...(recent.get(k) ?? create), createdAt: new Date() }; recent.set(k, row); return row; },
      findMany: async ({ where, skip = 0, take }: any) => [...recent.values()].filter((r) => r.deviceId === where.deviceId).sort((a, b) => +b.createdAt - +a.createdAt).slice(skip, take ? skip + take : undefined),
      deleteMany: async ({ where }: any) => { for (const [k, r] of recent) if ((!where.deviceId || r.deviceId === where.deviceId) && (!where.id || (where.id.in ? where.id.in.includes(r.id) : where.id === r.id))) recent.delete(k); },
    },
    barcodeLink: {
      findUnique: async ({ where }: any) => links.get(where.barcode) ?? null,
      create: async ({ data }: any) => { links.set(data.barcode, data); return data; },
    },
  };
}
