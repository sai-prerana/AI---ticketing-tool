import { Request, Response, NextFunction } from 'express';
import { logger } from '../utils/logger';

interface RequestWithId extends Request {
  requestId?: string;
  id?: string;
}

export const requestLogger = (req: RequestWithId, res: Response, next: NextFunction) => {
  const requestId = req.headers['x-request-id'] as string || req.id || 'no-id';
  const userAgent = req.get('user-agent') || '';
  const startTime = Date.now();

  req.requestId = requestId;

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logMessage = `${req.method} ${req.path} ${res.statusCode} ${duration}ms - ${userAgent} - ${requestId}`;

    if (res.statusCode >= 500) {
      logger.error(logMessage);
    } else if (res.statusCode >= 400) {
      logger.warn(logMessage);
    } else {
      logger.info(logMessage);
    }
  });

  next();
};

export default requestLogger;
