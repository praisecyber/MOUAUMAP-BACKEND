import { MongoClient } from 'mongodb';

export class DatabaseConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'DatabaseConfigurationError';
  }
}

let clientPromise;

export async function getDatabase() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    throw new DatabaseConfigurationError('MONGODB_URI is not configured on the backend.');
  }
  const databaseName = process.env.MONGODB_DB?.trim() || 'mouau_campus_map';

  if (!clientPromise) {
    const client = new MongoClient(uri, {
      dbName: databaseName,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 10_000
    });
    clientPromise = client.connect().then(() => client).catch(error => {
      clientPromise = null;
      void client.close().catch(closeError => {
        console.error('Could not close a failed MongoDB connection.', closeError.name);
      });
      throw error;
    });
  }

  const client = await clientPromise;
  return client.db(databaseName);
}

export async function pingDatabase() {
  const database = await getDatabase();
  await database.command({ ping: 1 });
}

export async function closeDatabase() {
  if (!clientPromise) return;
  const pendingClient = clientPromise;
  clientPromise = null;
  const client = await pendingClient.catch(() => null);
  if (client) await client.close();
}
