/**
 * File responsibility: Render short reason tags for recommendation cards.
 */
export default function ReasonTags({ tags }) {
  if (!tags || tags.length === 0) return null;

  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {tags.slice(0, 4).map((tag, index) => (
        <span key={index} className="inline-flex items-center rounded-full border border-orange-200/50 bg-white/90 px-2 py-0.5 text-xs font-medium text-orange-700 backdrop-blur-sm">
          {tag}
        </span>
      ))}
    </div>
  );
}
