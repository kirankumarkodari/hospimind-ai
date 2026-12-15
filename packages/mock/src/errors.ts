/** Thrown by selectors and mutations; the handlers turn it into a ProblemDetails reply. */
export class MockApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly title: string,
    detail?: string,
  ) {
    super(detail ?? title);
    this.name = 'MockApiError';
  }
}
