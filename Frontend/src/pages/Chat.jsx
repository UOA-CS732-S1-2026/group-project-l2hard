import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Compass, History } from 'lucide-react';
import PageChatComposer from '../component/chat/PageChatComposer.jsx';
import PageChatMessages from '../component/chat/PageChatMessages.jsx';
import PageChatSidebar from '../component/chat/PageChatSidebar.jsx';
import ChatSiteSidebarDrawer from '../component/chat/ChatSiteSidebarDrawer.jsx';
import { useChatPage } from '../hooks/useChatPage.js';

const SIDEBAR_COLLAPSED_STORAGE_KEY = 'forkcast_chat_sidebar_collapsed';

export default function ChatInterface() {
  const location = useLocation();
  const [isSiteSidebarOpen, setIsSiteSidebarOpen] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(() => {
    if (typeof window === 'undefined') return true;

    const isDesktop = window.innerWidth >= 768;
    if (!isDesktop) return false;

    return window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY) !== 'true';
  });

  useEffect(() => {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(
      SIDEBAR_COLLAPSED_STORAGE_KEY,
      isSidebarOpen ? 'false' : 'true'
    );
  }, [isSidebarOpen]);
  const searchContext = location.state || null;
  const {
    activeSessionId,
    currentMessages,
    defaultWelcomeMessage,
    handleApplySuggestion,
    handleClearSessions,
    handleDeleteSession,
    handleNewChat,
    handleSendMessage,
    inputValue,
    isLoading,
    pendingReply,
    pendingReplyLabel,
    pendingReplyTimestamp,
    scrollRef,
    sessions,
    setActiveSessionId,
    setInputValue,
  } = useChatPage(searchContext);

  return (
    <div className="fixed inset-0 flex w-full overflow-hidden bg-[#fdf5e6] font-body text-[#5d4037]">
      <a
        href="#chat-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[9999] focus:rounded-2xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-black focus:text-orange-700 focus:shadow-xl"
      >
        Skip to chat
      </a>
      <a
        href="#chat-input"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-16 focus:z-[9999] focus:rounded-2xl focus:bg-white focus:px-4 focus:py-3 focus:text-sm focus:font-black focus:text-orange-700 focus:shadow-xl"
      >
        Skip to message input
      </a>
      <ChatSiteSidebarDrawer
        isOpen={isSiteSidebarOpen}
        onClose={() => setIsSiteSidebarOpen(false)}
      />

      <div className="relative z-10 flex min-h-0 w-full flex-1">
        <div className="pointer-events-none absolute inset-0 -z-10 opacity-95">
          <img
            src="/menu-bg.png"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-[center_top]"
          />
        </div>
        <PageChatSidebar
          activeSessionId={activeSessionId}
          isOpen={isSidebarOpen}
          onClearSessions={handleClearSessions}
          onClose={() => setIsSidebarOpen(false)}
          onDeleteSession={handleDeleteSession}
          onNewChat={handleNewChat}
          onSelectSession={setActiveSessionId}
          sessions={sessions}
        />

        <main id="chat-main" className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white/65 backdrop-blur-xl md:m-4 md:rounded-[2rem] md:border md:border-white/40 md:shadow-[0_18px_60px_-20px_rgba(93,64,55,0.35)] lg:m-6 lg:rounded-[2.25rem]">
          <div className="pointer-events-none absolute right-4 top-6 hidden select-none flex-col gap-3 text-5xl opacity-10 sm:flex md:right-8 md:top-8 md:text-4xl">
            <span>🥟</span>
            <span>🍕</span>
          </div>

          <header className="z-10 shrink-0 border-b border-white/40 px-5 pb-3 pt-5 sm:px-6 md:border-b-0 md:px-8 md:pb-4 md:pt-8">
            <div className="flex items-start gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsSiteSidebarOpen((open) => !open)}
                className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-white/75 text-[#e64a19] shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#ffb703]/40 md:h-11 md:w-11"
                aria-label={isSiteSidebarOpen ? 'Hide site navigation' : 'Show site navigation'}
                title={isSiteSidebarOpen ? 'Hide site navigation' : 'Show site navigation'}
              >
                <Compass size={22} strokeWidth={2.5} />
              </button>

              <button
                type="button"
                onClick={() => setIsSidebarOpen((open) => !open)}
                className="mt-1 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-white/60 bg-white/75 text-[#e64a19] shadow-sm backdrop-blur transition-all hover:-translate-y-0.5 hover:bg-white hover:shadow-md focus:outline-none focus:ring-2 focus:ring-[#ffb703]/40 md:h-11 md:w-11"
                aria-label={isSidebarOpen ? 'Hide recent chats' : 'Show recent chats'}
                title={isSidebarOpen ? 'Hide recent chats' : 'Show recent chats'}
              >
                <History size={22} strokeWidth={2.5} />
              </button>

              <div className="min-w-0">
                <h1 className="font-brand bg-gradient-to-r from-[#e64a19] via-[#ffb300] to-[#4e342e] bg-clip-text text-3xl font-black tracking-wide text-transparent drop-shadow-[0_4px_12px_rgba(230,74,25,0.28)] md:text-4xl">
                  Forkcast Chat
                </h1>
                <p className="mt-1.5 max-w-2xl pr-12 text-xs text-stone-500 sm:text-sm md:mt-2 md:pr-20">
                  Your campus food guide for quick meals, drinks, and budget-friendly combos.
                </p>
              </div>
            </div>
          </header>

          <PageChatMessages
            messages={currentMessages}
            onSuggestionClick={handleApplySuggestion}
            pendingReply={pendingReply}
            pendingReplyLabel={pendingReplyLabel}
            pendingReplyTimestamp={pendingReplyTimestamp}
            scrollRef={scrollRef}
            welcomeMessage={defaultWelcomeMessage}
          />

          <PageChatComposer
            activeSessionId={activeSessionId}
            inputValue={inputValue}
            isLoading={isLoading}
            onChange={setInputValue}
            onSubmit={handleSendMessage}
          />
        </main>
      </div>
    </div>
  );
}
