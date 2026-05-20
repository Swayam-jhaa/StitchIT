import { z } from "zod";
import { AppError } from "../utils/error";

/**
 * Validates target data against a Zod schema.
 * Throws a structured AppError with code "VALIDATION_ERROR" and status 400 on failure.
 */
export function validateSchema<T>(schema: z.Schema<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new AppError(
      "Validation failed",
      "VALIDATION_ERROR",
      400,
      result.error.flatten()
    );
  }
  return result.data;
}
