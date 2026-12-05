import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

const indexName = 'username_optional_unique';
const collectionName = 'users';
const confirmed = process.argv.includes('--confirm');

if (!confirmed) {
  console.error(
    'This migration replaces the users.username unique index. Review backend/.env, stop the backend, then rerun with --confirm.',
  );
  process.exitCode = 1;
} else {
  try {
    const connection = await mongoose.connect(env.mongodbUri, { autoIndex: false });
    const database = connection.connection.db;
    const databaseName = database.databaseName;
    const collectionExists = (await database.listCollections({ name: collectionName }).toArray()).length > 0;

    if (!collectionExists) await database.createCollection(collectionName);

    const users = database.collection(collectionName);
    const duplicateUsernames = await users
      .aggregate([
        { $match: { username: { $type: 'string' } } },
        { $group: { _id: '$username', count: { $sum: 1 } } },
        { $match: { count: { $gt: 1 } } },
        { $limit: 1 },
      ])
      .toArray();

    if (duplicateUsernames.length > 0) {
      throw new Error('Duplicate usernames exist; resolve them before applying this index migration.');
    }

    const usernameIndexes = (await users.indexes()).filter(
      (index) => Object.keys(index.key).length === 1 && index.key.username === 1,
    );
    const hasExpectedIndex = usernameIndexes.some(
      (index) =>
        index.name === indexName &&
        index.unique === true &&
        index.partialFilterExpression?.username?.$type === 'string',
    );

    const namedButInvalid = usernameIndexes.find((index) => index.name === indexName && !hasExpectedIndex);
    if (namedButInvalid) await users.dropIndex(namedButInvalid.name);

    if (!hasExpectedIndex) {
      await users.createIndex(
        { username: 1 },
        {
          name: indexName,
          unique: true,
          partialFilterExpression: { username: { $type: 'string' } },
        },
      );
    }

    for (const index of usernameIndexes) {
      if (index.name !== indexName) await users.dropIndex(index.name);
    }

    console.info(`Optional username index is ready for database "${databaseName}".`);
  } catch (error) {
    console.error(
      'Optional username index migration failed:',
      error instanceof Error ? error.message : 'Unknown database error',
    );
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
