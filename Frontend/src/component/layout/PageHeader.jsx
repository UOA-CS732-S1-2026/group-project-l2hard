export default function PageHeader({ eyebrow, title, description, action, children }) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0">
        {eyebrow ? (
          <p className="mb-2 text-xs font-black uppercase tracking-[0.24em] text-orange-600/80">{eyebrow}</p>
        ) : null}
        <h1 className="font-brand text-4xl font-black text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
          {title}
        </h1>
        {description ? (
          <p className="mt-2 max-w-2xl rounded-xl bg-[#fff7e8]/38 px-2.5 py-1.5 text-sm font-semibold leading-6 text-stone-700 ring-1 ring-white/35 backdrop-blur-[2px] [text-shadow:0_1px_0_rgba(255,255,255,0.85)] md:text-base">
            {description}
          </p>
        ) : null}
        {children}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
