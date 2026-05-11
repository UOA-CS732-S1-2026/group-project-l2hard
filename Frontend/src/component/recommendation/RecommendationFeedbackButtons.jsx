/**
 * File responsibility: Render quick recommendation feedback buttons.
 */
export default function RecommendationFeedbackButtons({ onFeedback }) {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-orange-100 bg-orange-50/70 px-4 py-3">
      <span className="text-xs font-black uppercase tracking-[0.16em] text-orange-700">Was this useful?</span>
      <button
        type="button"
        onClick={() => onFeedback({ helpful: true })}
        className="rounded-full border border-lime-200 bg-white px-3 py-1.5 text-xs font-black text-lime-700 transition hover:bg-lime-50"
      >
        👍 Good match
      </button>
      <button
        type="button"
        onClick={() => onFeedback({ helpful: false })}
        className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-black text-stone-600 transition hover:bg-stone-50"
      >
        👎 Not for me
      </button>
    </div>
  );
}
