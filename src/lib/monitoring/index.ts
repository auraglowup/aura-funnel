/**
 * Error reporting facade. Sentry is wired here once a DSN exists
 * (NEXT_PUBLIC_SENTRY_DSN); until then errors go to the console.
 */
export interface ErrorReporter {
  captureException(error: unknown, context?: Record<string, unknown>): void;
}

let reporter: ErrorReporter = {
  captureException(error, context) {
    console.error('[monitoring]', error, context ?? {});
  },
};

export function setErrorReporter(r: ErrorReporter): void {
  reporter = r;
}

export function captureException(error: unknown, context?: Record<string, unknown>): void {
  reporter.captureException(error, context);
}
