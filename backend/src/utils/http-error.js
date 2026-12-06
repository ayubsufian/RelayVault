class HttpError extends Error {
  constructor(message, statusCode, code) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.isOperational = true;
    if (code) this.code = code;
  }
}

export default HttpError;
