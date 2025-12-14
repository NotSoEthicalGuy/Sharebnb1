/**
 * Centralized error handling utilities
 */

/**
 * Extract user-friendly error message from various error formats
 */
export const getErrorMessage = (error) => {
  if (!error) return 'An unexpected error occurred';

  // String error
  if (typeof error === 'string') return error;

  // Axios error
  if (error.response) {
    const { data } = error.response;
    
    if (data?.error) return data.error;
    if (data?.message) return data.message;
    if (data?.details) {
      if (Array.isArray(data.details)) {
        return data.details.map(d => 
          typeof d === 'object' && d.constraints 
            ? Object.values(d.constraints).join(', ')
            : String(d)
        ).join(', ');
      }
      return String(data.details);
    }
    
    // HTTP status messages
    switch (error.response.status) {
      case 400:
        return 'Invalid request. Please check your input.';
      case 401:
        return 'You need to be logged in to perform this action.';
      case 403:
        return 'You do not have permission to perform this action.';
      case 404:
        return 'The requested resource was not found.';
      case 409:
        return 'A conflict occurred. This resource may already exist.';
      case 422:
        return 'Validation failed. Please check your input.';
      case 500:
        return 'Server error. Please try again later.';
      case 503:
        return 'Service temporarily unavailable. Please try again later.';
      default:
        return `Error ${error.response.status}: ${error.response.statusText || 'An error occurred'}`;
    }
  }

  // Network error
  if (error.request) {
    return 'Network error. Please check your internet connection.';
  }

  // Generic error
  if (error.message) return error.message;
  if (error.error) return error.error;

  return 'An unexpected error occurred';
};

/**
 * Extract error details for display
 */
export const getErrorDetails = (error) => {
  if (!error?.response?.data?.details) return null;
  
  const details = error.response.data.details;
  return Array.isArray(details) ? details : [details];
};

/**
 * Get error code
 */
export const getErrorCode = (error) => {
  return error?.response?.data?.errorCode || error?.errorCode || null;
};

/**
 * Check if error is a network error
 */
export const isNetworkError = (error) => {
  return !error.response && error.request;
};

/**
 * Check if error is a validation error
 */
export const isValidationError = (error) => {
  return error?.response?.status === 400 || error?.response?.status === 422;
};

/**
 * Check if error requires authentication
 */
export const isAuthError = (error) => {
  return error?.response?.status === 401 || error?.response?.status === 403;
};

/**
 * Log error for debugging (in development) or reporting (in production)
 */
export const logError = (error, context = '') => {
  const errorInfo = {
    message: getErrorMessage(error),
    code: getErrorCode(error),
    status: error?.response?.status,
    url: error?.config?.url,
    method: error?.config?.method,
    context,
    timestamp: new Date().toISOString(),
  };

  console.error('Error logged:', errorInfo);

  // In production, send to error reporting service (e.g., Sentry)
  if (import.meta.env.PROD) {
    // Example: Sentry.captureException(error, { extra: errorInfo });
  }

  return errorInfo;
};

