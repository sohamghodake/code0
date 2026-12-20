// An Error that also carries an HTTP status code (and optional field details).
// Controllers throw these; the error handler turns them into JSON responses.
class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.details = details;
  }
}

module.exports = HttpError;
