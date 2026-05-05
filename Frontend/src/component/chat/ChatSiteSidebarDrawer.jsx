import { X } from 'lucide-react';
import Navbar from '../Navbar.jsx';

export default function ChatSiteSidebarDrawer({ isOpen, onClose }) {
  return (
    <>
      <div
        className={`fixed inset-0 z-[70] bg-stone-950/25 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`fixed inset-y-0 left-0 z-[80] w-[260px] max-w-[88vw] overflow-hidden rounded-r-[1.75rem] shadow-2xl transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Forkcast navigation sidebar"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 z-[90] rounded-full bg-white/75 p-2 text-stone-500 shadow-sm backdrop-blur transition-colors hover:bg-white hover:text-[#e64a19] focus:outline-none focus:ring-2 focus:ring-[#ffb703]/40"
          aria-label="Close navigation sidebar"
          title="Close navigation sidebar"
        >
          <X size={18} strokeWidth={2.5} />
        </button>

        <div className="h-full [&>aside]:h-full [&>aside]:w-full [&>aside]:rounded-r-[1.75rem] [&>aside]:border-r-0 [&>aside]:shadow-none md:[&>aside]:w-full">
          <Navbar forceExpanded onNavigate={onClose} />
        </div>
      </div>
    </>
  );
}
