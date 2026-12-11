import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { runInNewContext } from 'node:vm';
import { closeDatabase, getDatabase } from '../src/database.js';

const directoryPath = new URL('../../frontend/dist/directory.js', import.meta.url);
const directorySource = await readFile(directoryPath, 'utf8');
const directoryContext = { window: {} };
runInNewContext(directorySource, directoryContext, { filename: 'directory.js' });

const places = directoryContext.window.MOUAU_PLACES;
if (!Array.isArray(places) || places.some(place =>
  !place || typeof place.name !== 'string' || typeof place.category !== 'string'
)) {
  throw new Error('The bundled campus directory has an invalid format.');
}

try {
  const collection = (await getDatabase()).collection('places');
  const operations = places.map(place => {
    const digest = createHash('sha256')
      .update(`${place.category}\0${place.name}`)
      .digest('hex');
    const id = `directory-${digest}`;
    return {
      updateOne: {
        filter: { _id: id },
        update: {
          $setOnInsert: { ...place, id, _id: id, createdAt: new Date() }
        },
        upsert: true
      }
    };
  });
  const result = await collection.bulkWrite(operations, { ordered: false });
  console.log(`Seeded ${result.upsertedCount} new places; ${result.matchedCount} already existed.`);
} finally {
  await closeDatabase();
}
