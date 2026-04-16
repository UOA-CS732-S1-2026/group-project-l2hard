import { useLocation } from 'react-router-dom';
import PageChatComposer from '../component/chat/PageChatComposer.jsx';
import PageChatMessages from '../component/chat/PageChatMessages.jsx';
import PageChatSidebar from '../component/chat/PageChatSidebar.jsx';
import { useChatPage } from '../hooks/useChatPage.js';

export default function ChatInterface() {
  const location = useLocation();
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
    <div className="fixed inset-0 flex w-full overflow-hidden bg-[#fdf5e6] font-sans text-[#5d4037]">
      <div className="pointer-events-none absolute inset-0 z-0 opacity-80">
        <img
          src="/menu-bg.png"
          alt="Chat background"
          className="h-full w-full object-cover"
        />
      </div>

      <div className="relative z-10 flex min-h-0 w-full flex-1">
        <PageChatSidebar
          activeSessionId={activeSessionId}
          onClearSessions={handleClearSessions}
          onDeleteSession={handleDeleteSession}
          onNewChat={handleNewChat}
          onSelectSession={setActiveSessionId}
          sessions={sessions}
        />

        <main className="relative flex min-h-0 flex-1 flex-col overflow-hidden bg-white/65 backdrop-blur-xl md:m-4 md:rounded-[2rem] md:border md:border-white/40 md:shadow-[0_18px_60px_-20px_rgba(93,64,55,0.35)] lg:m-6 lg:rounded-[2.25rem]">
          <div className="pointer-events-none absolute right-4 top-6 hidden select-none flex-col gap-3 text-5xl opacity-10 sm:flex md:right-8 md:top-8 md:text-6xl">
            <span>🥟</span>
            <span>🥗</span>
            <span>🍕</span>
          </div>

          <header className="z-10 shrink-0 border-b border-white/40 px-5 pb-3 pt-5 sm:px-6 md:border-b-0 md:px-8 md:pb-4 md:pt-8">
            <h1 className="bg-gradient-to-r from-[#e64a19] via-[#ffb300] to-[#4e342e] bg-clip-text text-3xl font-black tracking-wide text-transparent drop-shadow-[0_4px_12px_rgba(230,74,25,0.28)] md:text-5xl">
              Forkcast
            </h1>
            <p className="mt-1.5 max-w-2xl pr-12 text-xs text-stone-500 sm:text-sm md:mt-2 md:pr-20">
              Your campus food guide for quick meals, drinks, and budget-friendly combos.
            </p>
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
