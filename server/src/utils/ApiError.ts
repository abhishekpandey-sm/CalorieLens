export type ErrorCode =
  | "INVALID_FILE_TYPE"
  | "FILE_TOO_LARGE"
  | "FILE_REQUIRED"
  | "UPLOAD_ERROR"
  | "INVALID_IMAGE"
  | "IMAGE_TOO_LARGE"
  | "AI_SERVICE_ERROR"
  | "INVALID_AI_RESPONSE"
  | "INTERNAL_SERVER_ERROR";

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: ErrorCode,
    options?: ErrorOptions
  ) {
    super(message, options);
    this.name = "ApiError";
  }
}
