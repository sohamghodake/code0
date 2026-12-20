require('dotenv').config();

const app = require('./app');
const { connectDB } = require('./config/db');

const PORT = process.env.PORT || 5000;
const MONGODB_URI = process.env.MONGODB_URI;

async function start() {
  if (!MONGODB_URI) {
    // Name the missing variable, never print connection strings.
    console.error('MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.');
    process.exit(1);
  }

  try {
    await connectDB(MONGODB_URI);
    console.log('Connected to MongoDB');
  } catch (err) {
    // err.message from the driver does not include the password, but we
    // still avoid logging the URI itself.
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`API listening on http://localhost:${PORT}`);
  });
}

start();
