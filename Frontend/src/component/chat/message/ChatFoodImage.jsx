/**
 * File responsibility: Render legacy image recommendations attached to chat messages.
 */
export default function ChatFoodImage({ image, recommendation }) {
  if (!image) return null;

  return (
    <div className="group mt-4 cursor-pointer overflow-hidden rounded-xl border border-white/60 bg-white shadow-md transition-all hover:scale-[1.02]">
      <img src={image} alt={recommendation?.name || 'Recommended food'} className="h-40 w-full object-cover opacity-90 transition-opacity group-hover:opacity-100" />
      {recommendation ? (
        <div className="bg-[#fcf9f2] p-4">
          <div className="mb-1 flex items-center justify-between">
            <h4 className="text-base font-bold text-gray-900">{recommendation.name}</h4>
            <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">{recommendation.rating}</span>
          </div>
          <p className="text-[11px] font-medium text-stone-500">{recommendation.desc}</p>
        </div>
      ) : null}
    </div>
  );
}
