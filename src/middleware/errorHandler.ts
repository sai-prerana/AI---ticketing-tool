import { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import { logger } from '../utils/logger';

interface RequestWithId extends Request {
  requestId?: string;
}

interface ErrorResponse {
  success: boolean;
  message: string;
  stack?: string;
  errors?: any[];
}

export const errorHandler: ErrorRequestHandler = (err, req: RequestWithId, res: Response, next: NextFunction) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  logger.error({
    message: err.message,
    stack: err.stack,
    path: req.path,
    method: req.method,
    requestId: req.requestId,
  });

  const errorResponse: ErrorResponse = {
    success: false,
    message,
  };

  // Don't expose stack traces in production
  if (process.env.NODE_ENV === 'development') {
    errorResponse.stack = err.stack;
  }

  res.status(statusCode).json(errorResponse);
};

export default errorHandler;
