// Runs before every test file (see "setupFilesAfterEnv" in package.json).
// Each test file gets its OWN database: the name from MONGODB_URI_TEST plus a
// random suffix. Collections are emptied between tests, and the whole database
// is dropped when the file finishes. Overlapping test runs therefore never
// share data, so they can't wipe each other's records.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { uniqueTestDbName } = require('./testDb');

const testUri = process.env.MONGODB_URI_TEST;
const mainUri = process.env.MONGODB_URI;

// Safety guard: the tests delete data, so never run them against the main
// database. The messages name the variables, never their values.
if (!testUri) {
  throw new Error('MONGODB_URI_TEST is not set in server/.env. Tests need their own database.');
}
if (testUri === mainUri) {
  throw new Error('MONGODB_URI_TEST must be different from MONGODB_URI. Refusing to wipe the main database.');
}

const dbName = uniqueTestDbName(testUri);

beforeAll(async () => {
  // dbName overrides the database named in the URI; host and credentials stay the same.
  await mongoose.connect(testUri, { dbName });
});

// Start every test with empty collections.
beforeEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

// Remove this file's database entirely, then disconnect.
afterAll(async () => {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.dropDatabase();
    }
  } finally {
    await mongoose.disconnect();
  }
});
