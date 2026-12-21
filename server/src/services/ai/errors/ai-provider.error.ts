export type AIProvider = "gemini" | "groq";

interface AIProviderErrorOptions {
  provider: AIProvider;
  retryable: boolean;
  fallbackEligible: boolean;
  statusCode?: number;
  cause?: unknown;
}

export class AIProviderError extends Error {
  public readonly provider: AIProvider;
  public readonly retryable: boolean;
  public readonly fallbackEligible: boolean;
  public readonly statusCode?: number;

  constructor(message: string, options: AIProviderErrorOptions) {
    super(message, { cause: options.cause });

    this.name = "AIProviderError";
    this.provider = options.provider;
    this.retryable = options.retryable;
    this.fallbackEligible = options.fallbackEligible;
    this.statusCode = options.statusCode;
  }
}