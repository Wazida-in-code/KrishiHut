import { MongoClient } from 'mongodb';

const client = new MongoClient(
  `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.0jmuayl.mongodb.net/`,
  {
    connectTimeoutMS: 10000,
    serverSelectionTimeoutMS: 10000,
  },
);

let connectPromise: Promise<MongoClient> | null = null;

export async function connectToMongoDB() {
  if (!connectPromise) {
    connectPromise = client.connect().catch((err) => {
      connectPromise = null;
      throw err;
    });
  }
  return connectPromise;
}

export const db = client.db("KrishiHut");

// Call this only when your application terminates
export async function disconnectFromMongoDB() {
  connectPromise = null;
  await client.close();
}