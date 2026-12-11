import { getDatabase } from './database.js';

function publicPlace(document) {
  const { _id, createdAt, updatedAt, ...place } = document;
  return { ...place, id: place.id || String(_id) };
}

export async function readPlaces() {
  const collection = (await getDatabase()).collection('places');
  const documents = await collection.find({}).sort({ createdAt: 1, _id: 1 }).toArray();
  return documents.map(publicPlace);
}

export async function findPlace(id) {
  const collection = (await getDatabase()).collection('places');
  const document = await collection.findOne({ _id: id });
  return document ? publicPlace(document) : null;
}

export async function createPlace(place) {
  const collection = (await getDatabase()).collection('places');
  await collection.insertOne({
    ...place,
    _id: place.id,
    createdAt: new Date()
  });
  return place;
}

export async function updatePlace(id, place) {
  const collection = (await getDatabase()).collection('places');
  const fields = { ...place };
  delete fields.id;
  const result = await collection.updateOne(
    { _id: id },
    { $set: { ...fields, updatedAt: new Date() } }
  );
  if (!result.matchedCount) return null;
  return findPlace(id);
}

export async function deletePlace(id) {
  const collection = (await getDatabase()).collection('places');
  const result = await collection.deleteOne({ _id: id });
  return result.deletedCount > 0;
}
