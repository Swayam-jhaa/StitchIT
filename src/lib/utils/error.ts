import { ZodError } from "zod";
import { logger } from "./logger";

/**
 * Custom application-specific error class that supports status codes, error codes, and details.
 */
export class AppError extends Error {
  constructor(
    public override message: string,
    public code: string = "INTERNAL_SERVER_ERROR",
    public status: number = 500,
    public details?: any
  ) {
    super(message);
    Object.setPrototypeOf(this, AppError.prototype);
  }
}

/**
 * Normalizes any caught error into a structured error object and logs it.
 */
export function handleError(error: unknown) {
  if (error instanceof ZodError) {
    const details = error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    logger.warn(`Zod ValidationError: ${error.message}`, { details });
    return {
      message: "Validation failed",
      code: "VALIDATION_ERROR",
      status: 400,
      details,
    };
  }

  if (error instanceof AppError) {
    logger.warn(`AppError [${error.code}]: ${error.message}`, {
      code: error.code,
      status: error.status,
      details: error.details,
    });
    return {
      message: error.message,
      code: error.code,
      status: error.status,
      details: error.details,
    };
  }

  if (error instanceof Error) {
    logger.error(`Unhandled Error: ${error.message}`, error);
    return {
      message: error.message,
      code: "INTERNAL_SERVER_ERROR",
      status: 500,
    };
  }

  logger.error("Unknown error occurred", error);
  return {
    message: "An unexpected error occurred",
    code: "INTERNAL_SERVER_ERROR",
    status: 500,
  };
}
