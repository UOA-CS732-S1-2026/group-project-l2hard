/**
 * File responsibility: Provide a consistent loading state across pages and sections.
 */
export default function LoadingState({ label = 'Loading...' }) {
  return (
    <div role="status" className="rounded-3xl border border-orange-100 bg-white/80 p-6 text-center text-sm font-semibold text-stone-500 shadow-sm">
      {label}
    </div>
  );
}
