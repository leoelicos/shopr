import { useEffect, useRef } from 'react';

/**
 * GOV.UK-style error summary: receives focus on a failed submit, lists each
 * problem as a link to its field.
 */
export function ErrorSummary({
  errors,
  formId,
  attempt,
}: {
  errors: Record<string, string>;
  formId: string;
  attempt: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const entries = Object.entries(errors);
  useEffect(() => {
    if (attempt > 0 && entries.length > 0) ref.current?.focus();
    // Focus only when a new submit attempt fails.
    // eslint-disable-next-line react/exhaustive-deps
  }, [attempt]);
  if (entries.length === 0) return null;

  const focusField = (name: string) => {
    const el = document.querySelector<HTMLElement>(`#${formId} [name="${name}"]`);
    el?.focus();
  };

  return (
    <div ref={ref} className="error-summary" role="alert" tabIndex={-1} aria-labelledby={`${formId}-errors`}>
      <h2 id={`${formId}-errors`}>
        {entries.length === 1 ? 'There’s a problem' : 'There are some problems'}
      </h2>
      <ul>
        {entries.map(([name, message]) =>
          name === 'form' ? (
            <li key={name}>{message}</li>
          ) : (
            <li key={name}>
              <a
                href={`#${formId}`}
                onClick={(e) => {
                  e.preventDefault();
                  focusField(name);
                }}
              >
                {message}
              </a>
            </li>
          ),
        )}
      </ul>
    </div>
  );
}
