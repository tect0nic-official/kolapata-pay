/** Error thrown by the API layer. Mirrors the backend envelope
 *  { error: { code, message } } — callers decide from `code` and
 *  display `message` verbatim. */
export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}
