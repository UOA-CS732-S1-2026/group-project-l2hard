export default function SurfaceCard({ as: Component = 'div', className = '', children, ...props }) {
  return (
    <Component
      className={`rounded-[2rem] border border-orange-100/80 bg-white/82 p-5 shadow-sm backdrop-blur-xl ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
