import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { EmailOutbox } from '../src/models/email-outbox.model.js';

await mongoose.connect(env.mongodbUri);
try {
  const result = await EmailOutbox.updateMany(
    { aggregateType: { $exists: false } },
    [{ $set: { aggregateType: { $cond: [{ $eq: ['$type', 'handoff-shared'] }, 'handoff', 'user'] } } }],
  );
  console.log(`Migrated ${result.modifiedCount} email outbox records.`);
} finally {
  await mongoose.disconnect();
}
