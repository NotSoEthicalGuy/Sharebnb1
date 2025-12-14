import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Internal server error';
    let details: any = null;
    let errorCode: string | null = null;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      
      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (typeof exceptionResponse === 'object') {
        const responseObj = exceptionResponse as any;
        message = responseObj.message || exception.message || message;
        details = responseObj.details || null;
        errorCode = responseObj.errorCode || null;
      }
    } else if (exception instanceof Error) {
      message = exception.message || message;
      
      // Handle database errors
      if (exception.message.includes('duplicate key')) {
        status = HttpStatus.CONFLICT;
        message = 'A record with this information already exists';
        errorCode = 'DUPLICATE_ENTRY';
      } else if (exception.message.includes('foreign key')) {
        status = HttpStatus.BAD_REQUEST;
        message = 'Invalid reference to related resource';
        errorCode = 'FOREIGN_KEY_VIOLATION';
      } else if (exception.message.includes('not null')) {
        status = HttpStatus.BAD_REQUEST;
        message = 'Required field is missing';
        errorCode = 'NULL_CONSTRAINT_VIOLATION';
      }
    }

    // Log error
    const errorLog = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      method: request.method,
      message,
      details,
      errorCode,
      stack: process.env.NODE_ENV === 'development' ? (exception as Error)?.stack : undefined,
    };

    this.logger.error(
      `${request.method} ${request.url} - ${status} - ${message}`,
      exception instanceof Error ? exception.stack : undefined,
    );

    // Send error response
    response.status(status).json({
      success: false,
      error: message,
      details,
      errorCode,
      statusCode: status,
      timestamp: errorLog.timestamp,
      path: request.url,
      ...(process.env.NODE_ENV === 'development' && { stack: (exception as Error)?.stack }),
    });
  }
}

