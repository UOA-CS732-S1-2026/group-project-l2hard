import { useEffect, useRef, useState } from 'react';
import Navbar from '../Navbar.jsx';

const widthMap = {
  content: 'max-w-6xl',
  standard: 'max-w-7xl',
  narrow: 'max-w-5xl',
};

const BACKGROUND_FADE_DISTANCE = 420;
const BACKGROUND_MIN_OPACITY = 0.25;

export default function AppShell({ children, width = 'standard', className = '', fadeBackgroundOnScroll = false }) {
  const maxWidth = widthMap[width] || width;
  const scrollerRef = useRef(null);
  const [backgroundOpacity, setBackgroundOpacity] = useState(1);

  useEffect(() => {
    if (!fadeBackgroundOnScroll) {
      return undefined;
    }

    const scroller = scrollerRef.current;
    let animationFrameId = 0;

    const updateBackgroundOpacity = () => {
      const scrollY = scroller?.scrollTop ?? 0;
      const progress = Math.min(Math.max(scrollY / BACKGROUND_FADE_DISTANCE, 0), 1);
      setBackgroundOpacity(1 - progress * (1 - BACKGROUND_MIN_OPACITY));
      animationFrameId = 0;
    };

    const handleScroll = () => {
      if (animationFrameId) return;
      animationFrameId = window.requestAnimationFrame(updateBackgroundOpacity);
    };

    updateBackgroundOpacity();
    scroller?.addEventListener('scroll', handleScroll, { passive: true });

    return () => {
      if (animationFrameId) window.cancelAnimationFrame(animationFrameId);
      scroller?.removeEventListener('scroll', handleScroll);
    };
  }, [fadeBackgroundOnScroll]);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] font-body md:flex-row">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-2xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-black focus:text-orange-700 focus:shadow-xl"
      >
        Skip to main content
      </a>
      <Navbar />
      <main
        ref={scrollerRef}
        id="main-content"
        className="relative z-10 min-h-0 flex-1 overflow-y-auto bg-[#fdf5e6] p-4 sm:p-6 md:p-8"
      >
        <img
          src="/menu-bg.png"
          className="pointer-events-none fixed inset-0 z-0 h-full w-full object-cover object-[center_top] transition-opacity duration-300 ease-out md:left-64 md:w-[calc(100%-16rem)]"
          style={{ opacity: backgroundOpacity }}
          alt=""
          aria-hidden="true"
        />
        <section className={`relative z-10 mx-auto ${maxWidth} pb-10 ${className}`}>{children}</section>
      </main>
    </div>
  );
}
