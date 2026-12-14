/**
 * Normalizes an arbitrary error (Axios HTTP error, timeout/network error,
 * or generic JS error) into a predictable shape:
 * { status, code, message, details, isNetworkError, raw }
 */
export function normalizeApiError(error) {
  if (!error || typeof error !== 'object') {
    return {
      status: undefined,
      code: undefined,
      message: 'Unknown error',
      details: undefined,
      isNetworkError: false,
      raw: error,
    };
  }

  const isAxiosLike =
    error.isAxiosError === true ||
    error.code === 'ECONNABORTED' ||
    Boolean(error.config && error.request && !error.response);

  if (error.response) {
    const { status, data } = error.response;
    const normalized = {
      status,
      code: undefined,
      message: undefined,
      details: undefined,
      isNetworkError: false,
      raw: error,
    };
    if (data && typeof data === 'object') {
      if (data.code !== undefined) normalized.code = data.code;
      if (typeof data.message === 'string' && data.message.length > 0) {
        normalized.message = data.message;
      }
      if (data.details !== undefined) normalized.details = data.details;
    }
    if (!normalized.message) normalized.message = `Request failed with status ${status}`;
    return normalized;
  }

  if (isAxiosLike) {
    return {
      status: undefined,
      code: undefined,
      message: error.message || 'Network request failed',
      details: undefined,
      isNetworkError: true,
      raw: error,
    };
  }

  return {
    status: undefined,
    code: undefined,
    message: error.message || 'Unknown error',
    details: undefined,
    isNetworkError: false,
    raw: error,
  };
}
