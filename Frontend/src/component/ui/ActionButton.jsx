const variants = {
  primary: 'bg-orange-600 text-white shadow-md hover:bg-orange-700',
  secondary: 'border border-orange-100 bg-white/85 text-stone-700 hover:bg-white',
  danger: 'border border-red-100 bg-red-50 text-red-600 hover:bg-red-100',
};

export default function ActionButton({ as: Component = 'button', variant = 'primary', className = '', children, ...props }) {
  return (
    <Component
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-black transition hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-60 ${variants[variant] || variants.primary} ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
