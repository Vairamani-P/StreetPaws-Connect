import AppError from '../utils/AppError.js';

export default function validate(schemas) {
  return (request, _response, next) => {
    try {
      if (schemas.body) {
        request.validatedBody = schemas.body.parse(request.body);
      }
      if (schemas.query) {
        request.validatedQuery = schemas.query.parse(request.query);
      }
      if (schemas.params) {
        request.validatedParams = schemas.params.parse(request.params);
      }
      next();
    } catch (error) {
      if (error?.issues) {
        const details = error.issues.map((issue) => ({
          field: issue.path.join('.') || 'body',
          message: issue.message,
        }));
        next(
          new AppError(
            'The request contains invalid fields',
            422,
            'VALIDATION_ERROR',
            details,
          ),
        );
        return;
      }
      next(error);
    }
  };
}
