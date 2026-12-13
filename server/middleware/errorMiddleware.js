import logger from '../config/logger.js';

export default function errorMiddleware(error, _request, response, next) {
  void next;
  let statusCode = error.statusCode >= 400 && error.statusCode < 600
    ? error.statusCode
    : 500;
  let errorCode = error.code || (statusCode === 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR');
  let message = error.message;

  if (error.name === 'MulterError') {
    statusCode = ['LIMIT_FILE_SIZE', 'LIMIT_FILE_COUNT', 'LIMIT_PART_COUNT'].includes(error.code)
      ? 413
      : 400;
    errorCode = error.code;
    message = statusCode === 413 ? 'Upload exceeds the allowed limits' : 'Upload request is invalid';
  } else if (error.name === 'ValidationError') {
    statusCode = 422;
    errorCode = 'DATABASE_VALIDATION_ERROR';
    message = 'The request contains invalid fields';
  } else if (error.code === 11000) {
    statusCode = 409;
    errorCode = 'DUPLICATE_RESOURCE';
    message = 'A record with these details already exists';
  } else if (error.name === 'CastError') {
    statusCode = 400;
    errorCode = 'INVALID_IDENTIFIER';
    message = 'A request identifier is invalid';
  }

  if (statusCode >= 500) {
    logger.error({
      event: 'request_failed',
      errorName: typeof error.name === 'string' ? error.name.slice(0, 80) : 'Error',
      errorCode: typeof error.code === 'string' || typeof error.code === 'number'
        ? error.code
        : 'INTERNAL_ERROR',
      statusCode,
    });
  }

  response.status(statusCode).json({
    success: false,
    error: {
      code: errorCode,
      message: statusCode === 500
        ? 'An unexpected server error occurred'
        : message,
      ...(error.details ? { details: error.details } : {}),
    },
  });
}
