import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

const collectionName = 'users';
const confirmed = process.argv.includes('--confirm');

if (!confirmed) {
  console.error(
    'This migration renames users.username to users.name. Review backend/.env, stop the backend, then rerun with --confirm.',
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
    const usernameIndexes = (await users.indexes()).filter((index) =>
      Object.hasOwn(index.key, 'username'),
    );

    for (const index of usernameIndexes) await users.dropIndex(index.name);

    const result = await users.updateMany(
      { username: { $exists: true } },
      [
        { $set: { name: { $ifNull: ['$name', '$username'] } } },
        { $unset: 'username' },
      ],
    );

    console.info(
      `Renamed the username field for ${result.modifiedCount} account(s) in database "${databaseName}".`,
    );
  } catch (error) {
    console.error(
      'Username-to-name migration failed:',
      error instanceof Error ? error.message : 'Unknown database error',
    );
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
