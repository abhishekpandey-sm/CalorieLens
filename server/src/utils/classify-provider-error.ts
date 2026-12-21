import { AIProviderError, type AIProvider } from "../services/ai/errors/ai-provider.error";

interface ErrorDetails {
  message?: string;
  status?: number;
  code?: string;
  name?: string;
}

const NETWORK_ERROR_CODES = new Set([
  "ECONNRESET",
  "ETIMEDOUT",
  "ECONNREFUSED",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EAI_AGAIN",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
]);

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getErrorDetails(error: unknown): ErrorDetails {
  if (!isObject(error)) {
    return {};
  }

  const status =
    typeof error.status === "number"
      ? error.status
      : typeof error.statusCode === "number"
        ? error.statusCode
        : undefined;

  return {
    message:
      typeof error.message === "string"
        ? error.message
        : undefined,
    status,
    code: typeof error.code === "string" ? error.code : undefined,
    name: typeof error.name === "string" ? error.name : undefined,
  };
}

function isRetryableStatus(status?: number): boolean {
  return (
    status === 429 ||
    (status !== undefined && status >= 500 && status <= 599)
  );
}

function isNetworkError(error: unknown): boolean {
  let current: unknown = error;

  // Inspect the original error and a few nested causes.
  for (let depth = 0; depth < 4 && isObject(current); depth++) {
    const details = getErrorDetails(current);

    if (
      (details.code && NETWORK_ERROR_CODES.has(details.code)) ||
      details.name === "APIConnectionTimeoutError" ||
      details.name === "APIConnectionError" ||
      details.name === "TimeoutError"
    ) {
      return true;
    }

    current = current.cause;
  }

  return false;
}

export function classifyProviderError(
  provider: AIProvider,
  error: unknown
): AIProviderError {
  if (error instanceof AIProviderError) {
    return error;
  }

  const details = getErrorDetails(error);

  const retryable =
  isRetryableStatus(details.status) || isNetworkError(error);

  return new AIProviderError(
    details.message ?? `${provider} provider request failed.`,
    {
        provider,
        retryable,
        fallbackEligible: retryable,
        statusCode: details.status,
        cause: error,
    }
  )
}
