// An Error that carries an HTTP status code, so controllers can simply
// `throw new AppError('Item not found', 404)` and the central error
// handler turns it into a consistent JSON response.
class AppError extends Error {
  constructor(message, statusCode = 500) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
  }
}

module.exports = AppError;
