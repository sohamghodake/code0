const HttpError = require('../utils/HttpError');

// Runs when no route matched.
function notFound(req, res, next) {
  next(new HttpError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

module.exports = notFound;
