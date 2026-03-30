import { Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatChatDateTime } from '../../utils/date.js';

const findLastRestaurantName = (text) => {
  const matches = [...text.matchAll(/Restaurant:\s*(.+)/gi)];
  const lastMatch = matches.at(-1);

  if (!lastMatch) return null;

  return lastMatch[1]?.trim() || null;
};

const normalizeMapLinks = (content) =>
  content.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (match, label, href, offset) => {
    if (!/google\.[^/\s]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|googleusercontent\.com\/maps|maps\./i.test(href)) {
      return match;
    }

    if (!/view on map|map/i.test(label.trim())) {
      return match;
    }

    const restaurantName = findLastRestaurantName(content.slice(0, offset));
    return `[${restaurantName || label.trim()}](${href})`;
  });

export default function PageChatMessages({
  messages,
  pendingReply,
  pendingReplyLabel,
  scrollRef,
}) {
  return (
    <div
      ref={scrollRef}
      className="custom-scrollbar flex-1 space-y-6 overflow-y-auto p-8 scroll-smooth"
    >
      {messages.length === 0 ? (
        <div className="animate-in fade-in flex h-full flex-col items-center justify-center text-center opacity-80 duration-500">
          <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-full border border-white/60 bg-white/50 text-4xl text-orange-500 shadow-sm">
            ✨
          </div>
          <h2 className="mb-3 text-3xl font-bold text-[#4e342e]">
            How can I help you today?
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-stone-500">
            Type a prompt below to discover new culinary options, check budgets,
            or ask about nearby restaurants.
          </p>
        </div>
      ) : (
        messages.map((message) => {
          const isUser = message.role === 'user';
          const isPendingForMessage = pendingReply?.userMessageId === message.id;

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
                  {formatChatDateTime(message.timestamp)}
                </p>

                <div
                  className={`rounded-2xl p-4 text-sm leading-relaxed shadow-sm ${
                    isUser
                      ? 'rounded-tr-none bg-[#ffccbc] text-[#4e342e]'
                      : 'rounded-tl-none border border-white/60 bg-white/80 text-gray-700 backdrop-blur-sm'
                  }`}
                >
                  {message.content ? (
                    <div className="prose prose-sm max-w-none text-inherit prose-p:my-0 prose-li:my-1 prose-strong:text-inherit prose-a:no-underline">
                      <ReactMarkdown
                        remarkPlugins={[remarkGfm]}
                        components={{
                          a: ({ href, children }) => {
                            const isGoogleMapLink =
                              typeof href === 'string' &&
                              /google\.[^/\s]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|googleusercontent\.com\/maps|maps\./i.test(
                                href
                              );

                            if (!href) {
                              return <span>{children}</span>;
                            }

                            if (isGoogleMapLink) {
                              return (
                                <a
                                  href={href}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-3 inline-flex items-center rounded-full border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-100 hover:text-orange-800"
                                >
                                  {children}
                                </a>
                              );
                            }

                            return (
                              <a
                                href={href}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-orange-700 underline underline-offset-2"
                              >
                                {children}
                              </a>
                            );
                          },
                          p: ({ children }) => (
                            <p className="whitespace-pre-wrap">{children}</p>
                          ),
                        }}
                      >
                        {normalizeMapLinks(message.content)}
                      </ReactMarkdown>
                    </div>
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
                    <span>{pendingReplyLabel}</span>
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
  );
}
