const mongoose = require('mongoose');

// Connect to MongoDB. The URI is passed in so the app and the tests
// can use different databases.
async function connectDB(uri) {
  if (!uri) {
    throw new Error('No MongoDB connection string was provided.');
  }
  await mongoose.connect(uri);
}

async function disconnectDB() {
  await mongoose.disconnect();
}

module.exports = { connectDB, disconnectDB };
