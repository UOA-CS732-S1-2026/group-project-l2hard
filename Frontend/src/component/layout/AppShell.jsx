import Navbar from '../Navbar.jsx';

const widthMap = {
  content: 'max-w-6xl',
  standard: 'max-w-7xl',
  narrow: 'max-w-5xl',
};

export default function AppShell({ children, width = 'standard', className = '' }) {
  const maxWidth = widthMap[width] || width;

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] font-sans md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-2xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-black focus:text-orange-700 focus:shadow-xl"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main-content" className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <div className="pointer-events-none absolute inset-0 -z-10">
          <img src="/menu-bg.png" className="h-full w-full object-cover object-[center_top] opacity-95" alt="" aria-hidden="true" />
        </div>
        <section className={`mx-auto ${maxWidth} pb-10 ${className}`}>{children}</section>
      </main>
    </div>
  );
}
