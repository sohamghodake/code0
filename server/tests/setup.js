// Runs before every test file (see "setupFilesAfterEnv" in package.json).
// Connects to the separate TEST database and empties it between tests.
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const { connectDB, disconnectDB } = require('../config/db');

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

beforeAll(async () => {
  await connectDB(testUri);
});

// Start every test with empty collections.
beforeEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await disconnectDB();
});
