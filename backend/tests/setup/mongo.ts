/**
 * Preloaded once for the whole `bun test` run (see bunfig.toml): starts a
 * throw-away single-node MongoDB replica set (transactions need a replica
 * set) and shares one client. Each test then works in its own database.
 */
import { afterAll } from 'bun:test';
import { MongoClient } from 'mongodb';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

const replSet = await MongoMemoryReplSet.create({ replSet: { count: 1, storageEngine: 'wiredTiger' } });
const client = await MongoClient.connect(replSet.getUri());
(globalThis as { __testMongoClient?: MongoClient }).__testMongoClient = client;

afterAll(async () => {
  await client.close();
  await replSet.stop();
});
