const crypto = require('crypto');

// MongoDB Atlas allows database names shorter than 38 characters.
const MAX_NAME_LENGTH = 37;
const SUFFIX_LENGTH = 7; // "_" + 6 hex characters

// The database name inside a MongoDB connection string, e.g.
//   mongodb://localhost:27017/tracker-test?retryWrites=true  ->  "tracker-test"
//   mongodb+srv://user:pass@cluster.example.net/tracker-test ->  "tracker-test"
// Falls back to "test" (MongoDB's own default) when the URI names no database.
function databaseNameFromUri(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri);
  const name = match ? decodeURIComponent(match[1]) : '';
  return name || 'test';
}

// A database name just for this test file: the name from MONGODB_URI_TEST plus
// a short random suffix, e.g. "tracker-test_3fa9c1". Overlapping test runs
// therefore never share (and never wipe) each other's data.
function uniqueTestDbName(uri, randomHex = crypto.randomBytes(3).toString('hex')) {
  const base = databaseNameFromUri(uri).slice(0, MAX_NAME_LENGTH - SUFFIX_LENGTH);
  return `${base}_${randomHex}`;
}

module.exports = { MAX_NAME_LENGTH, databaseNameFromUri, uniqueTestDbName };
