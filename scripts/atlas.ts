import { mongo } from 'mongoose';
import { copyPortfolio } from './transfer';

async function main() {
  const uri = process.env.DB_URL;
  if (!uri?.startsWith('mongodb+srv://')) {
    throw new Error('Expected a MongoDB Atlas URI.');
  }
  const name = 'zihad_portfolio';
  const source = new mongo.MongoClient('mongodb://127.0.0.1:27017', { serverSelectionTimeoutMS: 5000 });
  const target = new mongo.MongoClient(uri, { serverSelectionTimeoutMS: 10000 });
  try {
    const remote = target.db(name);
    await remote.command({ ping: 1 });
    console.log('Atlas connection verified.');
    if (!process.argv.includes('--copy')) return;
    const count = await copyPortfolio(source.db(name), remote);
    console.log(`Inserted ${count} records. Verified posts, projects and media against local MongoDB.`);
  } finally {
    await Promise.all([source.close(), target.close()]);
  }
}

main().catch((error) => {
  // Driver errors may include the connection string. Never log raw errors.
  if (error.message?.startsWith('Conflict in ')) console.error('Destination differs; transfer stopped without overwriting data.');
  else if (error.code === 18 || error.code === 8000) console.error('Atlas rejected authentication. Check the private URI.');
  else if (error.name === 'MongoServerSelectionError') console.error('Atlas connection failed. Check network access, DNS and TLS.');
  else console.error('Transfer or verification failed. Keep the local database active.');
  process.exitCode = 1;
});
