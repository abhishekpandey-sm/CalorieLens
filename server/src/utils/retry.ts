import { AIProviderError } from "../services/ai/errors/ai-provider.error";


interface RetryOptions {
  maxAttempts?: number;
  baseDelayMs?: number;
}

export async function retry<T>(
  operation: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const {
    maxAttempts = 3,
    baseDelayMs = 500,
  } = options;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await operation();
    } catch (error) {
      const isRetryable =
        error instanceof AIProviderError && error.retryable;

      const hasAttemptsRemaining = attempt < maxAttempts;

      if (!isRetryable || !hasAttemptsRemaining) {
        throw error;
      }

      const delay = baseDelayMs * 2 ** (attempt - 1);

      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }

  throw new Error("Retry operation failed unexpectedly.");
}