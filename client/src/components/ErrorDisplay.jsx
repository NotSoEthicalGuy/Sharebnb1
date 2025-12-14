import React from 'react';

export default function ErrorDisplay({ error, onRetry, onDismiss, className = '' }) {
  if (!error) return null;

  // Extract error message from different error formats
  const getErrorMessage = () => {
    if (typeof error === 'string') return error;
    if (error?.response?.data?.error) return error.response.data.error;
    if (error?.response?.data?.message) return error.response.data.message;
    if (error?.message) return error.message;
    if (error?.error) return error.error;
    return 'An unexpected error occurred';
  };

  // Extract error details
  const getErrorDetails = () => {
    if (error?.response?.data?.details) {
      return Array.isArray(error.response.data.details)
        ? error.response.data.details
        : [error.response.data.details];
    }
    return null;
  };

  // Get error code
  const errorCode = error?.response?.data?.errorCode || error?.errorCode;

  // Determine error type for styling
  const getErrorType = () => {
    const status = error?.response?.status;
    if (status === 401) return 'unauthorized';
    if (status === 403) return 'forbidden';
    if (status === 404) return 'notFound';
    if (status === 422 || status === 400) return 'validation';
    if (status >= 500) return 'server';
    return 'general';
  };

  const errorType = getErrorType();
  const errorMessage = getErrorMessage();
  const errorDetails = getErrorDetails();

  const errorConfig = {
    unauthorized: {
      icon: '🔒',
      title: 'Authentication Required',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      textColor: 'text-yellow-800',
    },
    forbidden: {
      icon: '🚫',
      title: 'Access Denied',
      bgColor: 'bg-orange-50',
      borderColor: 'border-orange-200',
      textColor: 'text-orange-800',
    },
    notFound: {
      icon: '🔍',
      title: 'Not Found',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200',
      textColor: 'text-blue-800',
    },
    validation: {
      icon: '⚠️',
      title: 'Validation Error',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200',
      textColor: 'text-yellow-800',
    },
    server: {
      icon: '⚠️',
      title: 'Server Error',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      textColor: 'text-red-800',
    },
    general: {
      icon: '❌',
      title: 'Error',
      bgColor: 'bg-red-50',
      borderColor: 'border-red-200',
      textColor: 'text-red-800',
    },
  };

  const config = errorConfig[errorType];

  return (
    <div
      className={`${config.bgColor} ${config.borderColor} border rounded-lg p-4 mb-4 ${className}`}
    >
      <div className="flex items-start">
        <div className="flex-shrink-0">
          <span className="text-2xl">{config.icon}</span>
        </div>
        <div className="ml-3 flex-1">
          <h3 className={`text-sm font-medium ${config.textColor} mb-1`}>
            {config.title}
          </h3>
          <p className={`text-sm ${config.textColor}`}>{errorMessage}</p>
          
          {errorDetails && errorDetails.length > 0 && (
            <div className="mt-2">
              <ul className="list-disc list-inside text-sm space-y-1">
                {errorDetails.map((detail, index) => {
                  if (typeof detail === 'object' && detail.constraints) {
                    return Object.values(detail.constraints).map((constraint, idx) => (
                      <li key={`${index}-${idx}`} className={config.textColor}>
                        {constraint}
                      </li>
                    ));
                  }
                  return (
                    <li key={index} className={config.textColor}>
                      {typeof detail === 'string' ? detail : JSON.stringify(detail)}
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {errorCode && (
            <p className="text-xs text-gray-500 mt-2">Error Code: {errorCode}</p>
          )}

          <div className="mt-4 flex gap-2">
            {onRetry && (
              <button
                onClick={onRetry}
                className="text-sm font-medium text-primary hover:text-primary-dark underline"
              >
                Try again
              </button>
            )}
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="text-sm font-medium text-gray-600 hover:text-gray-800 underline"
              >
                Dismiss
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

