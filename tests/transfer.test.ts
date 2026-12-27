import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { mongo } from 'mongoose';
import { copyPortfolio } from '../scripts/transfer';

test('transfer retains media references, dates and drafts; reruns do not overwrite edits', async t => {
  const client = new mongo.MongoClient('mongodb://127.0.0.1:27017', { serverSelectionTimeoutMS: 3000 });
  const prefix = `portfolio_test_${randomUUID()}`;
  const from = client.db(`${prefix}_local`);
  const to = client.db(`${prefix}_target`);
  t.after(async () => {
    try { await from.dropDatabase(); await to.dropDatabase(); } finally { await client.close(); }
  });
  const file = randomUUID();
  const post = { _id: randomUUID(), mediaIds: [file], published: false, updatedAt: new Date(), title: 'বাংলা' };
  await from.collection<{_id:string}>('media').insertOne({_id:file});
  await from.collection<typeof post>('posts').insertOne(post);
  await from.collection('unrelated').insertOne({title:'not portfolio content'});
  assert.equal(await copyPortfolio(from, to), 2);
  assert.deepEqual(await to.collection('posts').findOne(), post);
  assert.equal(await to.collection('unrelated').countDocuments(), 0);
  assert.equal(await copyPortfolio(from, to), 0);
  await to.collection('posts').updateOne({}, {$set:{title:'Existing remote edit'}});
  await assert.rejects(copyPortfolio(from, to), /conflict/i);
  assert.equal((await to.collection('posts').findOne())?.title, 'Existing remote edit');
});
