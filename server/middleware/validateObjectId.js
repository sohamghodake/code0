const HttpError = require('../utils/HttpError');

// MongoDB ids are 24 hexadecimal characters. Anything else is a bad request,
// so we answer 400 before touching the database.
function validateObjectId(req, res, next) {
  if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
    return next(new HttpError(400, 'Invalid application id'));
  }
  next();
}

module.exports = validateObjectId;
