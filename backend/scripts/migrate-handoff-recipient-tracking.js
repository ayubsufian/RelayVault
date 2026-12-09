import mongoose from 'mongoose';
import { env } from '../src/config/env.js';

const confirmed = process.argv.includes('--confirm');

if (!confirmed) {
  console.error(
    'This migration enables per-recipient handoff links. Back up the database and stop the backend, then rerun with --confirm. Existing active handoffs must be resent to enable recipient-link tracking.',
  );
  process.exitCode = 1;
} else {
  try {
    const connection = await mongoose.connect(env.mongodbUri, { autoIndex: false });
    const database = connection.connection.db;
    const handoffs = database.collection('handoffs');
    const tokens = database.collection('handofftokens');
    const collections = new Set(
      (await database.listCollections({}, { nameOnly: true }).toArray()).map(({ name }) => name),
    );

    if (!collections.has('handoffs')) await database.createCollection('handoffs');
    if (!collections.has('handofftokens')) await database.createCollection('handofftokens');

    let tokenIndexes = await tokens.indexes();
    for (const index of tokenIndexes) {
      const keys = Object.entries(index.key);
      if (index.unique === true && keys.length === 1 && keys[0][0] === 'handoffId') {
        await tokens.dropIndex(index.name);
      }
    }

    await tokens.updateMany(
      { recipientIndex: { $exists: false } },
      { $set: { recipientIndex: null } },
    );
    await handoffs.updateMany(
      { viewedRecipientIndex: { $exists: false } },
      { $set: { viewedRecipientIndex: null } },
    );
    await handoffs.updateMany(
      { recipientTrackingEnabled: { $exists: false } },
      { $set: { recipientTrackingEnabled: false } },
    );

    tokenIndexes = await tokens.indexes();
    const hasNonUniqueHandoffIndex = tokenIndexes.some((index) =>
      index.unique !== true &&
      Object.keys(index.key).length === 1 &&
      index.key.handoffId === 1,
    );
    if (!hasNonUniqueHandoffIndex) {
      await tokens.createIndex({ handoffId: 1 }, { name: 'handoffId_1' });
    }

    const recipientIndexName = 'handoffId_1_recipientIndex_1_unique';
    const recipientIndex = tokenIndexes.find((index) => index.name === recipientIndexName);
    const recipientIndexIsValid = recipientIndex &&
      recipientIndex.unique === true &&
      recipientIndex.key.handoffId === 1 &&
      recipientIndex.key.recipientIndex === 1 &&
      Object.keys(recipientIndex.key).length === 2 &&
      recipientIndex.partialFilterExpression?.recipientIndex?.$type === 'number';

    if (recipientIndex && !recipientIndexIsValid) {
      throw new Error(`Index "${recipientIndexName}" exists with an unexpected definition`);
    }
    if (!recipientIndexIsValid) {
      await tokens.createIndex(
        { handoffId: 1, recipientIndex: 1 },
        {
          unique: true,
          name: recipientIndexName,
          partialFilterExpression: { recipientIndex: { $type: 'number' } },
        },
      );
    }

    console.info(
      `Enabled per-recipient handoff tokens in database "${database.databaseName}". Existing links remain untracked; resend active handoffs to issue unique links.`,
    );
  } catch (error) {
    console.error(
      'Handoff recipient tracking migration failed:',
      error instanceof Error ? error.message : 'Unknown database error',
    );
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  }
}
