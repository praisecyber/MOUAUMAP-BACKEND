import { getDatabase } from './database.js';

let tokenIndexesPromise;

async function getTokenCollection() {
  const collection = (await getDatabase()).collection('push_tokens');
  if (!tokenIndexesPromise) {
    tokenIndexesPromise = collection.createIndex({ token: 1 }, { unique: true }).catch(error => {
      tokenIndexesPromise = null;
      throw error;
    });
  }
  await tokenIndexesPromise;
  return collection;
}

export async function registerPushToken(uid, token, platform) {
  const collection = await getTokenCollection();
  await collection.updateOne(
    { token },
    { $set: { uid, token, platform, updatedAt: new Date() } },
    { upsert: true }
  );
}

export async function removePushToken(uid, token) {
  const collection = await getTokenCollection();
  await collection.deleteOne({ uid, token });
}
