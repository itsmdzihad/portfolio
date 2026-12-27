import { isDeepStrictEqual } from 'node:util';
import type { mongo } from 'mongoose';

const collections = ['media', 'posts', 'projects'] as const;
type PortfolioRecord = { _id: string; [key: string]: unknown };

// One-time transfer for this small owner-managed site. Stop writes before copying.
export async function copyPortfolio(source: mongo.Db, destination: mongo.Db) {
  const batches = await Promise.all(collections.map(async (name) => {
    const local = source.collection<PortfolioRecord>(name);
    const remote = destination.collection<PortfolioRecord>(name);
    const records = await local.find().toArray();
    const existing = new Map((await remote.find().toArray()).map(doc => [doc._id, doc]));
    const byId = new Map(records.map(doc => [doc._id, doc]));
    for (const [id, doc] of existing) {
      if (!isDeepStrictEqual(doc, byId.get(id))) {
        throw new Error(`Conflict in ${name}. No remote records overwritten.`);
      }
    }
    return { name, local, remote, records, missing: records.filter(doc => !existing.has(doc._id)) };
  }));
  let inserted = 0;
  for (const { remote, missing } of batches) {
    if (missing.length) inserted += (await remote.insertMany(missing)).insertedCount;
  }
  for (const { name, local, remote } of batches) {
    const current = await local.find().sort({ _id: 1 }).toArray();
    const copied = await remote.find().sort({ _id: 1 }).toArray();
    if (!isDeepStrictEqual(current, copied)) throw new Error(`Verification failed for ${name}.`);
  }
  return inserted;
}
