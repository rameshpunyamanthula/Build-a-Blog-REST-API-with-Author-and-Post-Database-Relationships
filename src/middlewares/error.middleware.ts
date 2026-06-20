import { Request, Response, NextFunction } from 'express';
import { Prisma } from '@prisma/client';

export interface CustomError extends Error {
  statusCode?: number;
}

export function errorHandler(
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  // Log the error for internal tracking (exclude query logs if they clutter)
  console.error('[Error Handler]:', err);

  // Default response values
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';

  // Handle Prisma Known Request Errors (database constraints)
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    switch (err.code) {
      case 'P2002': {
        // Unique constraint violation (e.g. duplicate email)
        statusCode = 400; // or 409
        const targets = (err.meta?.target as string[]) || [];
        message = `A record with this ${targets.join(', ') || 'field'} already exists.`;
        break;
      }
      case 'P2003': {
        // Foreign key constraint violation (e.g. invalid author_id)
        statusCode = 400;
        message = 'Foreign key constraint failed. The referenced record does not exist.';
        break;
      }
      case 'P2025': {
        // Record not found
        statusCode = 404;
        message = err.meta?.cause as string || 'Record not found.';
        break;
      }
      default:
        statusCode = 400;
        message = `Database error: ${err.message}`;
        break;
    }
  }

  res.status(statusCode).json({
    error: {
      message,
      status: statusCode,
    },
  });
}
