/**
 * Error message sanitization utilities
 * SECURITY: Maps technical database errors to user-friendly messages
 * Prevents information disclosure about database structure
 */

interface DatabaseError {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
}

/**
 * Map PostgreSQL/Supabase error codes to user-friendly messages
 */
export const mapDatabaseError = (error: DatabaseError | Error | any): string => {
  // Extract error code and message
  const code = error?.code || (error as any)?.code;
  const message = error?.message || '';
  const details = error?.details || '';

  // PostgreSQL/Supabase error code mappings
  switch (code) {
    // Not found errors
    case 'PGRST116':
      return 'Resource not found';

    // Unique constraint violations (duplicate key)
    case '23505':
      return 'This record already exists';

    // Foreign key violations
    case '23503':
      return 'Invalid reference. The related record does not exist';

    // Not null violations
    case '23502':
      // Try to extract column name from details
      const columnMatch = details.match(/column "(\w+)"/);
      if (columnMatch) {
        return `The field "${columnMatch[1]}" is required`;
      }
      return 'A required field is missing';

    // Check constraint violations
    case '23514':
      return 'Invalid data. Please check your input and try again';

    // Permission denied (RLS)
    case '42501':
    case 'PGRST301':
      return 'Access denied. You do not have permission to perform this action';

    // Invalid text representation (e.g., malformed array)
    case '22P02':
      return 'Invalid data format. Please check your input';

    // Value too long
    case '22001':
      return 'Input is too long. Please shorten your input';

    // Undefined column
    case '42703':
      return 'Invalid input. Please check your data and try again';

    // Connection/timeout errors
    case '08000':
    case '08003':
      return 'Connection error. Please try again';

    // Default: Generic error
    default:
      // Check if message contains sensitive information
      if (isSensitiveError(message)) {
        return 'An error occurred. Please try again or contact support if the problem persists';
      }
      // Return sanitized message (remove database structure hints)
      return sanitizeErrorMessage(message);
  }
};

/**
 * Check if error message contains sensitive information
 */
const isSensitiveError = (message: string): boolean => {
  const sensitivePatterns = [
    /column "[\w_]+"/i, // Column names
    /table "[\w_]+"/i, // Table names
    /relation "[\w_]+"/i, // Relation names
    /schema "[\w_]+"/i, // Schema names
    /constraint "[\w_]+"/i, // Constraint names
    /foreign key/i,
    /primary key/i,
    /sql state/i,
    /postgresql/i,
    /postgres/i,
    /plpgsql/i,
  ];

  return sensitivePatterns.some(pattern => pattern.test(message));
};

/**
 * Sanitize error message by removing sensitive information
 */
const sanitizeErrorMessage = (message: string): string => {
  if (!message) {
    return 'An error occurred. Please try again';
  }

  let sanitized = message;

  // Remove column names
  sanitized = sanitized.replace(/column "[\w_]+"/gi, 'field');

  // Remove table names
  sanitized = sanitized.replace(/table "[\w_]+"/gi, 'table');

  // Remove relation names
  sanitized = sanitized.replace(/relation "[\w_]+"/gi, 'resource');

  // Remove constraint names
  sanitized = sanitized.replace(/constraint "[\w_]+"/gi, 'constraint');

  // Remove SQL state codes
  sanitized = sanitized.replace(/SQL state [0-9A-Z]+/gi, '');

  // Remove detailed error codes
  sanitized = sanitized.replace(/code: [0-9A-Z]+/gi, '');

  // Remove hints that expose database structure
  sanitized = sanitized.replace(/hint:.*$/gi, '');

  // Clean up multiple spaces
  sanitized = sanitized.replace(/\s+/g, ' ').trim();

  // If message is now empty or too technical, return generic message
  if (!sanitized || sanitized.length < 5) {
    return 'An error occurred. Please try again';
  }

  return sanitized;
};

/**
 * Get user-friendly error message from any error type
 */
export const getUserFriendlyError = (error: unknown): string => {
  if (!error) {
    return 'An unexpected error occurred';
  }

  // If it's already a user-friendly string, return it
  if (typeof error === 'string') {
    // Check if it looks like a database error
    if (isSensitiveError(error)) {
      return sanitizeErrorMessage(error);
    }
    return error;
  }

  // If it's an Error object or database error
  if (error instanceof Error || (error as any)?.code) {
    const mapped = mapDatabaseError(error);
    return mapped;
  }

  // Fallback
  return 'An error occurred. Please try again';
};

/**
 * Log technical error details for debugging (dev only)
 * SECURITY: Only logs in development mode
 */
export const logTechnicalError = (error: unknown, context?: string): void => {
  if (import.meta.env.DEV) {
    const contextMsg = context ? `[${context}] ` : '';
    console.error(`${contextMsg}Technical error:`, error);
  }
};

