/**
 * File responsibility: Render compact inline status text for forms and actions.
 */
export default function InlineStatus({ children, tone = 'neutral' }) {
  const toneClass = {
    neutral: 'text-stone-500',
    success: 'text-lime-700',
    error: 'text-rose-600',
  }[tone] || 'text-stone-500';

  if (!children) return null;

  return <p className={`text-sm font-semibold ${toneClass}`}>{children}</p>;
}
