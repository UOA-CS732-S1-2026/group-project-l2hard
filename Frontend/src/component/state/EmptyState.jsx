/**
 * File responsibility: Provide a consistent empty state across pages and sections.
 */
export default function EmptyState({ title = 'Nothing here yet', description, action }) {
  return (
    <div className="rounded-3xl border border-dashed border-orange-200 bg-orange-50/60 p-6 text-center">
      <h3 className="text-base font-black text-[#4e342e]">{title}</h3>
      {description ? <p className="mt-2 text-sm text-stone-500">{description}</p> : null}
      {action ? <div className="mt-4">{action}</div> : null}
    </div>
  );
}
