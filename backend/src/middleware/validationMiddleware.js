import { AppError } from './errorMiddleware.js';

/**
 * Validate req.body against a Zod schema and forward structured field errors.
 */
export function validateBody(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      return next(new AppError('Invalid request payload', 400, result.error.flatten().fieldErrors));
    }
    req.body = result.data;
    return next();
  };
}
