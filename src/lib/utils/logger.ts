/**
 * Simple structured console logger for the StitchIT application.
 */

export const logger = {
  info(message: string, meta?: Record<string, any>) {
    console.log(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "INFO",
        message,
        ...meta,
      })
    );
  },

  warn(message: string, meta?: Record<string, any>) {
    console.warn(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "WARN",
        message,
        ...meta,
      })
    );
  },

  error(message: string, error?: any, meta?: Record<string, any>) {
    console.error(
      JSON.stringify({
        timestamp: new Date().toISOString(),
        level: "ERROR",
        message,
        error: error instanceof Error 
          ? { name: error.name, message: error.message, stack: error.stack }
          : error,
        ...meta,
      })
    );
  },
};
