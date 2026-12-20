const express = require('express');
const applicationRoutes = require('./routes/applications');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

// Builds the Express app without starting it, so tests can import it
// and call it with Supertest.
const app = express();

app.use(express.json());

// Quick check that the server is running.
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/applications', applicationRoutes);

// These two must come last: first "no route matched", then the error handler.
app.use(notFound);
app.use(errorHandler);

module.exports = app;
