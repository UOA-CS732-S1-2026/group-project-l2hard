/**
 * File responsibility: Provide a consistent recoverable error state across pages and sections.
 */
export default function ErrorState({ title = 'Something went wrong', message, onRetry }) {
  return (
    <div role="alert" className="rounded-3xl border border-rose-100 bg-rose-50/70 p-6 text-center">
      <h3 className="text-base font-black text-rose-700">{title}</h3>
      {message ? <p className="mt-2 text-sm text-rose-600">{message}</p> : null}
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-4 rounded-full bg-rose-600 px-4 py-2 text-sm font-bold text-white transition hover:bg-rose-700">
          Try again
        </button>
      ) : null}
    </div>
  );
}
