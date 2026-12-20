const HttpError = require('../utils/HttpError');

// Every error response has the same shape:
//   { "error": { "message": "...", "details": { field: "message" } } }
// "details" is only included for validation errors.
function sendError(res, status, message, details) {
  const body = { error: { message } };
  if (details) body.error.details = details;
  res.status(status).json(body);
}

// A friendlier message for a value that could not be converted,
// e.g. "deadline must be a valid date" instead of "Cast to date failed ...".
function castMessage(err) {
  const kind = String(err.kind || 'value').toLowerCase();
  return `${err.path} must be a valid ${kind}`;
}

// Express knows this is an error handler because it takes four arguments.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Errors we threw on purpose (400, 404, 409).
  if (err instanceof HttpError) {
    return sendError(res, err.status, err.message, err.details);
  }

  // Mongoose schema validation failed: collect a message per field.
  if (err.name === 'ValidationError') {
    const details = {};
    for (const [field, fieldError] of Object.entries(err.errors)) {
      details[field] = fieldError.name === 'CastError' ? castMessage(fieldError) : fieldError.message;
    }
    return sendError(res, 400, 'Validation failed', details);
  }

  // A value could not be converted to the right type.
  if (err.name === 'CastError') {
    return sendError(res, 400, 'Validation failed', { [err.path]: castMessage(err) });
  }

  // The request body was not valid JSON.
  if (err.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Request body is not valid JSON');
  }

  // Other request problems Express reports itself, e.g. a body that is too
  // large (413). "expose" means the message is safe to show the client.
  if (err.expose && err.status >= 400 && err.status < 500) {
    return sendError(res, err.status, err.message);
  }

  // Anything else is unexpected: log it for us, keep the reply generic.
  console.error(err);
  return sendError(res, 500, 'Something went wrong on the server');
}

module.exports = errorHandler;
