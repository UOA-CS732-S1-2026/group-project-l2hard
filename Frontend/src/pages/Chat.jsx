import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Home,
  MessageSquare,
  History,
  Mic,
  Send,
  Smile,
  Image as ImageIcon,
  LogOut,
  Plus,
  Loader2,
} from 'lucide-react';
import {
  CHAT_ERROR_MESSAGE,
  CHAT_STORAGE_KEY,
  DEFAULT_CHAT_TITLE,
} from '../constants/chat.js';
import {
  requestChatStream,
  requestConversationTitle,
} from '../services/chatApi.js';

const createId = () => crypto.randomUUID();

const formatDateTime = (timestamp = Date.now()) =>
  new Date(timestamp).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const parseLegacyTimestamp = (value) => {
  if (!value) return Date.now();

  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? Date.now() : parsed;
};

const normalizeMessage = (message) => ({
  id: message.id ?? createId(),
  role: message.role ?? (message.type === 'ai' ? 'model' : 'user'),
  content: message.content ?? message.text ?? '',
  timestamp: message.timestamp ?? parseLegacyTimestamp(message.time),
  image: message.image,
  recommendation: message.recommendation,
});

const normalizeSession = (session) => ({
  id: session.id ?? createId(),
  title: session.title ?? DEFAULT_CHAT_TITLE,
  updatedAt: session.updatedAt ?? Date.now(),
  messages: Array.isArray(session.messages)
    ? session.messages.map(normalizeMessage)
    : [],
});

const createDefaultSessions = () => [
  normalizeSession({
    id: 'sample-session',
    title: 'Healthy Salad under $15',
    updatedAt: Date.now() - 24 * 60 * 60 * 1000,
    messages: [
      {
        id: 'sample-user-1',
        role: 'user',
        content: 'I need a salad under $15.',
        timestamp: Date.now() - 24 * 60 * 60 * 1000,
      },
      {
        id: 'sample-model-1',
        role: 'model',
        content: 'Sure! Green Bowl is just 5 mins away and costs $12. Here is a preview:',
        timestamp: Date.now() - 24 * 60 * 60 * 1000 + 60 * 1000,
        image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?w=400',
        recommendation: {
          name: 'Green Bowl Salad',
          rating: '4.9 ★',
          desc: '150m away • Mixed greens & avocado',
        },
      },
    ],
  }),
];

const createSearchSession = (searchContext) =>
  normalizeSession({
    id: createId(),
    title: `${searchContext.cuisine} under $${searchContext.budget}`,
    updatedAt: Date.now(),
    messages: [
      {
        id: createId(),
        role: 'user',
        content: `I have $${searchContext.budget} and I'm craving some ${searchContext.cuisine} within a ${searchContext.distance} min walk. What do you recommend?`,
        timestamp: Date.now(),
      },
      {
        id: createId(),
        role: 'model',
        content: `Got it! Let me check the best ${searchContext.cuisine} options under $${searchContext.budget} near you...`,
        timestamp: Date.now(),
      },
    ],
  });

const createDraftSession = () => ({
  id: createId(),
  title: DEFAULT_CHAT_TITLE,
  updatedAt: Date.now(),
  messages: [],
});

const loadInitialSessions = () => {
  const savedSessions = localStorage.getItem(CHAT_STORAGE_KEY);

  if (!savedSessions) {
    return createDefaultSessions();
  }

  try {
    const parsedSessions = JSON.parse(savedSessions);

    if (!Array.isArray(parsedSessions) || parsedSessions.length === 0) {
      return createDefaultSessions();
    }

    return parsedSessions.map(normalizeSession);
  } catch (error) {
    console.error('Failed to parse chat sessions', error);
    return createDefaultSessions();
  }
};

const buildUpdatedSession = (session, messages, overrides = {}) => ({
  ...session,
  ...overrides,
  messages,
  updatedAt: Date.now(),
});

const ChatInterface = () => {
  const location = useLocation();
  const searchContext = location.state || null;
  const initialSessionsRef = useRef(null);
  const appliedSearchRef = useRef(null);

  if (!initialSessionsRef.current) {
    initialSessionsRef.current = loadInitialSessions();
  }

  const [inputValue, setInputValue] = useState('');
  const [sessions, setSessions] = useState(initialSessionsRef.current);
  const [activeSessionId, setActiveSessionId] = useState(
    initialSessionsRef.current[0]?.id ?? null
  );
  const [isLoading, setIsLoading] = useState(false);
  const [pendingReply, setPendingReply] = useState(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const scrollRef = useRef(null);
  const activeSession =
    sessions.find((session) => session.id === activeSessionId) || null;
  const currentMessages = activeSession?.messages ?? [];

  const upsertSession = (nextSession) => {
    setSessions((previousSessions) => [
      nextSession,
      ...previousSessions.filter((session) => session.id !== nextSession.id),
    ]);
  };

  useEffect(() => {
    localStorage.setItem(CHAT_STORAGE_KEY, JSON.stringify(sessions));
  }, [sessions]);

  useEffect(() => {
    if (!searchContext) return;

    const searchKey = JSON.stringify(searchContext);
    if (appliedSearchRef.current === searchKey) return;

    const searchSession = createSearchSession(searchContext);
    appliedSearchRef.current = searchKey;
    upsertSession(searchSession);
    setActiveSessionId(searchSession.id);
  }, [searchContext]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [currentMessages, pendingReply]);

  useEffect(() => {
    if (!pendingReply) {
      setElapsedSeconds(0);
      return;
    }

    setElapsedSeconds(
      Math.max(0, Math.floor((Date.now() - pendingReply.startedAt) / 1000))
    );

    const intervalId = window.setInterval(() => {
      setElapsedSeconds(
        Math.max(0, Math.floor((Date.now() - pendingReply.startedAt) / 1000))
      );
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [pendingReply]);

  const updateSessionMessages = (sessionId, nextMessages, overrides = {}) => {
    setSessions((previousSessions) => {
      const session =
        previousSessions.find((item) => item.id === sessionId) ||
        createDraftSession();
      const nextSession = buildUpdatedSession(session, nextMessages, overrides);

      return [
        nextSession,
        ...previousSessions.filter((item) => item.id !== nextSession.id),
      ];
    });
  };

  const generateTitle = async (messages, fallbackTitle) => {
    try {
      const data = await requestConversationTitle(messages);
      return data.title || fallbackTitle;
    } catch (error) {
      console.error('Title generation failed', error);
      return fallbackTitle;
    }
  };

  const handleSendMessage = async () => {
    const trimmedInput = inputValue.trim();
    if (!trimmedInput || isLoading) return;

    const userMessage = {
      id: createId(),
      role: 'user',
      content: trimmedInput,
      timestamp: Date.now(),
    };

    const baseSession = activeSession || createDraftSession();
    const targetSessionId = activeSession?.id ?? baseSession.id;
    const nextMessages = [...(baseSession.messages ?? []), userMessage];

    setInputValue('');
    setActiveSessionId(targetSessionId);
    updateSessionMessages(targetSessionId, nextMessages, {
      title: baseSession.title ?? DEFAULT_CHAT_TITLE,
    });

    setIsLoading(true);
    setPendingReply({
      userMessageId: userMessage.id,
      startedAt: Date.now(),
      stage: 'sending',
    });

    try {
      const response = await requestChatStream(nextMessages);

      if (!response.ok) throw new Error('Failed to get response');
      if (!response.body) throw new Error('No response body');

      setPendingReply((current) =>
        current ? { ...current, stage: 'thinking' } : null
      );

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      const modelMessageId = createId();
      let modelContent = '';
      let hasReceivedFirstChunk = false;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        if (!chunk) continue;

        if (!hasReceivedFirstChunk) {
          hasReceivedFirstChunk = true;
          setPendingReply(null);
        }

        modelContent += chunk;

        updateSessionMessages(targetSessionId, [
          ...nextMessages,
          {
            id: modelMessageId,
            role: 'model',
            content: modelContent,
            timestamp: Date.now(),
          },
        ]);
      }

      setPendingReply(null);

      const sessionNeedsGeneratedTitle =
        (baseSession.title ?? DEFAULT_CHAT_TITLE) === DEFAULT_CHAT_TITLE &&
        nextMessages.length === 1;

      if (sessionNeedsGeneratedTitle && modelContent.trim()) {
        const newTitle = await generateTitle(nextMessages, DEFAULT_CHAT_TITLE);
        updateSessionMessages(
          targetSessionId,
          [
            ...nextMessages,
            {
              id: modelMessageId,
              role: 'model',
              content: modelContent,
              timestamp: Date.now(),
            },
          ],
          { title: newTitle }
        );
      }
    } catch (error) {
      console.error('Chat error:', error);
      setPendingReply(null);

      updateSessionMessages(targetSessionId, [
        ...nextMessages,
        {
          id: createId(),
          role: 'model',
          content: CHAT_ERROR_MESSAGE,
          timestamp: Date.now(),
        },
      ]);
    } finally {
      setPendingReply(null);
      setIsLoading(false);
    }
  };

  const getPendingReplyLabel = () => {
    if (!pendingReply) return '';
    if (pendingReply.stage === 'sending') {
      return `Forkcast is thinking... ${elapsedSeconds}s`;
    }

    return `Forkcast is working... ${elapsedSeconds}s`;
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#fdf5e6] p-6 font-sans text-[#5d4037]">
      <aside className="mr-6 flex w-64 flex-col rounded-3xl border border-white/50 bg-white/40 p-4 shadow-sm backdrop-blur-md transition-all">
        <div className="mb-6 flex shrink-0 cursor-default items-center gap-3 px-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#8d6e63] text-xl text-white shadow-md">
            🍜
          </div>
          <span className="text-2xl font-bold tracking-tight text-[#4e342e]">
            LOG
          </span>
        </div>

        <button
          onClick={() => setActiveSessionId(null)}
          className="mb-6 flex shrink-0 items-center gap-3 rounded-2xl bg-[#e64a19] px-4 py-3 font-semibold text-white shadow-md transition-all hover:-translate-y-0.5 hover:bg-[#d84315] hover:shadow-lg"
        >
          <MessageSquare size={18} />
          <span>New Chat</span>
          <Plus size={18} className="ml-auto" />
        </button>

        <div className="custom-scrollbar -mx-2 flex-1 overflow-y-auto px-2">
          <div className="mb-3 flex items-center gap-2 px-2 text-xs font-bold uppercase tracking-wider text-stone-500">
            <History size={14} />
            <span>Recent Chats</span>
          </div>
          <ul className="space-y-1">
            {sessions.map((session) => (
              <li
                key={session.id}
                onClick={() => setActiveSessionId(session.id)}
                className={`group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-sm transition-all duration-200 ${
                  activeSessionId === session.id
                    ? 'bg-white/80 font-semibold text-[#4e342e] shadow-sm'
                    : 'text-stone-500 hover:bg-white/50 hover:text-[#4e342e]'
                }`}
                title={session.title}
              >
                <MessageSquare
                  size={14}
                  className={`shrink-0 ${
                    activeSessionId === session.id
                      ? 'text-[#e64a19]'
                      : 'opacity-40 group-hover:opacity-100'
                  }`}
                />
                <div className="min-w-0 flex-1">
                  <div className="truncate">{session.title}</div>
                  <div className="mt-0.5 text-[10px] text-stone-400">
                    {formatDateTime(session.updatedAt)}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-4 shrink-0 space-y-2 border-t border-white/40 pt-4">
          <Link
            to="/"
            className="group flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-stone-600 transition-colors hover:bg-white/50 hover:text-[#4e342e]"
          >
            <Home
              size={18}
              className="text-stone-400 transition-colors group-hover:text-[#e64a19]"
            />
            <span className="text-sm font-semibold">Back to Home</span>
          </Link>

          <div className="group flex cursor-pointer items-center gap-3 rounded-2xl bg-white/30 p-2 transition-colors hover:bg-white/50">
            <img
              src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex"
              alt="Avatar"
              className="h-10 w-10 rounded-full border-2 border-white bg-amber-100"
            />
            <span className="flex-1 text-sm font-semibold text-[#4e342e]">
              Alex
            </span>
            <LogOut
              size={18}
              className="text-gray-400 transition-colors group-hover:text-red-500"
            />
          </div>
        </div>
      </aside>

      <main className="relative flex flex-1 flex-col overflow-hidden rounded-3xl border border-white/30 bg-white/20 shadow-inner backdrop-blur-sm">
        <div className="pointer-events-none absolute right-10 top-10 flex select-none flex-col gap-4 text-6xl opacity-10">
          <span>🥟</span>
          <span>🥗</span>
          <span>🍕</span>
        </div>

        <header className="z-10 shrink-0 p-8 pb-4">
          <h1 className="text-3xl font-semibold tracking-tight text-gray-800/80">
            AI Culinary Assistant
          </h1>
        </header>

        <div
          ref={scrollRef}
          className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-8 scroll-smooth"
        >
          {currentMessages.length === 0 ? (
            <div className="animate-in fade-in flex h-full flex-col items-center justify-center text-center opacity-80 duration-500">
              <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/60 bg-white/50 text-4xl text-orange-500 shadow-sm">
                ✨
              </div>
              <h2 className="mb-3 text-3xl font-bold text-[#4e342e]">
                How can I help you today?
              </h2>
              <p className="max-w-md text-sm leading-relaxed text-stone-500">
                Type a prompt below to discover new culinary options, check
                budgets, or ask about nearby restaurants.
              </p>
            </div>
          ) : (
            currentMessages.map((message) => {
              const isUser = message.role === 'user';
              const isPendingForMessage =
                pendingReply?.userMessageId === message.id;

              return (
                <div
                  key={message.id}
                  className={`animate-in fade-in slide-in-from-bottom-2 flex gap-4 duration-300 ${
                    isUser ? 'justify-end' : 'justify-start'
                  }`}
                >
                  {!isUser && (
                    <div className="mt-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-lg shadow-sm">
                      🍜
                    </div>
                  )}

                  <div
                    className={`max-w-[70%] space-y-1 ${
                      isUser ? 'text-right' : ''
                    }`}
                  >
                    <p className="px-2 text-[10px] text-gray-500">
                      {formatDateTime(message.timestamp)}
                    </p>

                    <div
                      className={`rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                        isUser
                          ? 'rounded-tr-none bg-[#ffccbc] text-[#4e342e]'
                          : 'rounded-tl-none border border-white/60 bg-white/80 text-gray-700 backdrop-blur-sm'
                      }`}
                    >
                      {message.content ? (
                        <p className="whitespace-pre-wrap">{message.content}</p>
                      ) : (
                        <div className="flex items-center gap-2 text-gray-400">
                          <Loader2 size={16} className="animate-spin" />
                          <span>Thinking...</span>
                        </div>
                      )}

                      {message.image && (
                        <div className="group mt-4 cursor-pointer overflow-hidden rounded-xl border border-white/60 bg-white shadow-md transition-all hover:scale-[1.02]">
                          <img
                            src={message.image}
                            alt="Recommendation"
                            className="h-40 w-full object-cover opacity-90 transition-opacity group-hover:opacity-100"
                          />
                          {message.recommendation && (
                            <div className="bg-[#fcf9f2] p-4">
                              <div className="mb-1 flex items-center justify-between">
                                <h4 className="font-serif text-base font-bold text-gray-900">
                                  {message.recommendation.name}
                                </h4>
                                <span className="rounded-full bg-orange-500 px-2 py-0.5 text-[10px] font-bold text-white">
                                  {message.recommendation.rating}
                                </span>
                              </div>
                              <p className="text-[11px] font-medium text-stone-500">
                                {message.recommendation.desc}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {isUser && isPendingForMessage && (
                      <div className="mt-2 flex items-center justify-end gap-2 px-1 text-xs text-gray-500">
                        <Loader2 size={12} className="animate-spin text-orange-500" />
                        <span>{getPendingReplyLabel()}</span>
                      </div>
                    )}
                  </div>

                  {isUser && (
                    <img
                      src="https://api.dicebear.com/7.x/avataaars/svg?seed=Alex"
                      className="mt-4 h-10 w-10 shrink-0 rounded-full border-2 border-white shadow-sm"
                      alt="Me"
                    />
                  )}
                </div>
              );
            })
          )}
        </div>

        <div className="z-10 shrink-0 p-8 pt-2">
          <div className="focus-within:ring-2 flex items-center gap-4 rounded-full border border-white/10 bg-[#a0522d] px-6 py-3 shadow-xl ring-orange-300 transition-all">
            <Mic
              size={20}
              className="cursor-pointer text-white/60 transition-colors hover:text-white"
            />
            <input
              type="text"
              value={inputValue}
              onChange={(event) => setInputValue(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleSendMessage();
                }
              }}
              disabled={isLoading}
              placeholder={
                activeSessionId
                  ? 'Type your reply...'
                  : 'Ask me about any food or restaurants...'
              }
              className="flex-1 border-none bg-transparent text-sm text-white outline-none placeholder:text-white/50 disabled:cursor-not-allowed disabled:opacity-70"
            />
            <div className="flex items-center gap-4 text-white/60">
              <Smile size={20} className="cursor-pointer hover:text-white" />
              <ImageIcon size={20} className="cursor-pointer hover:text-white" />
              <button
                onClick={handleSendMessage}
                disabled={!inputValue.trim() || isLoading}
                className="rounded-full bg-white/20 p-2 text-white transition-colors hover:bg-white/40 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default ChatInterface;
