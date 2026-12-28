type ErrorWithMessage = {
  message: string;
};

function isErrorWithMessage(error: unknown): error is ErrorWithMessage {
  return (
    typeof error === 'object' &&
    error !== null &&
    'message' in error &&
    typeof (error as Record<string, unknown>).message === 'string'
  );
}

function toErrorWithMessage(maybeError: unknown): ErrorWithMessage {
  if (isErrorWithMessage(maybeError)) return maybeError;

  try {
    return new Error(JSON.stringify(maybeError));
  } catch {
    // fallback in case there's an error stringifying the maybeError
    // like with circular references for example.
    return new Error(String(maybeError));
  }
}

export function getErrorMessage(error: unknown) {
  return toErrorWithMessage(error).message;
}

/**
 * For the error pages. In production React and the browser only give technical English texts, for
 * example "Minified React error #441", so people get one fixed sentence. The page shows the ID.
 */
export function getPublicErrorMessage(error: unknown) {
  const message = process.env.NODE_ENV === 'production' ? '' : getErrorMessage(error).trim();
  return message || 'An unexpected error occurred. Please try again.';
}

export function getErrorWithStack(error: unknown) {
  const isError = error instanceof Error;

  if (isError) return { name: error.name, message: error.message, stack: error.stack };

  return { message: getErrorMessage(error) };
}
