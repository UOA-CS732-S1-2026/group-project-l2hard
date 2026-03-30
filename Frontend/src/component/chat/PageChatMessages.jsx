import { Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { FOOD_CARD_BACKGROUND_SRC } from '../../constants/foodCard.js';
import { formatChatDateTime } from '../../utils/date.js';

const GOOGLE_MAP_LINK_PATTERN =
  /google\.[^/\s]+\/maps|maps\.app\.goo\.gl|goo\.gl\/maps|googleusercontent\.com\/maps|maps\./i;

const findLastRestaurantName = (text) => {
  const matches = [...text.matchAll(/Restaurant:\s*(.+)/gi)];
  const lastMatch = matches.at(-1);

  if (!lastMatch) return null;

  return lastMatch[1]?.trim() || null;
};

const normalizeMapLinks = (content) =>
  content.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/gi, (match, label, href, offset) => {
    if (!GOOGLE_MAP_LINK_PATTERN.test(href)) {
      return match;
    }

    if (!/view on map|map/i.test(label.trim())) {
      return match;
    }

    const restaurantName = findLastRestaurantName(content.slice(0, offset));
    return `[${restaurantName || label.trim()}](${href})`;
  });

const extractCardField = (section, label) => {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = section.match(new RegExp(`^${escapedLabel}:\\s*(.+)$`, 'im'));
  return match?.[1]?.trim() ?? '';
};

const buildCardBody = (lines) =>
  lines
    .slice(1)
    .join('\n')
    .replace(/^Food:\s*.+$/gim, '')
    .replace(/^Dish:\s*.+$/gim, '')
    .replace(/^Reason:\s*.+$/gim, '')
    .replace(/^Price:\s*.+$/gim, '')
    .replace(/^Map:\s*\[[^\]]+\]\((https?:\/\/[^\s)]+)\)\s*$/gim, '')
    .trim();

const extractRestaurantCards = (content = '') => {
  const normalizedContent = normalizeMapLinks(content);
  const headingMatches = [...normalizedContent.matchAll(/^##\s+(.+)$/gm)];

  if (headingMatches.length === 0) {
    return {
      intro: normalizedContent.trim(),
      cards: [],
    };
  }

  const intro = normalizedContent.slice(0, headingMatches[0].index).trim();
  const cards = headingMatches.map((match, index) => {
    const sectionStart = match.index ?? 0;
    const sectionEnd =
      index < headingMatches.length - 1
        ? headingMatches[index + 1].index
        : normalizedContent.length;
    const section = normalizedContent.slice(sectionStart, sectionEnd).trim();
    const lines = section.split('\n');
    const title = lines[0].replace(/^##\s+/, '').trim();
    const mapMatch = section.match(/Map:\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/i);
    const dish = extractCardField(section, 'Food') || extractCardField(section, 'Dish') || title;
    const reason = extractCardField(section, 'Reason');
    const price = extractCardField(section, 'Price');
    const body = buildCardBody(lines);

    return {
      id: `${title}-${index}`,
      title,
      dish,
      reason,
      price,
      body,
      mapHref: mapMatch?.[2] ?? null,
      mapLabel: mapMatch?.[1] ?? title,
      heroImage: FOOD_CARD_BACKGROUND_SRC,
    };
  });

  return { intro, cards };
};

const MarkdownContent = ({ content }) => (
  <div className="prose prose-sm max-w-none text-inherit prose-p:my-0 prose-li:my-1 prose-strong:text-inherit prose-a:no-underline">
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        a: ({ href, children }) => {
          const isGoogleMapLink =
            typeof href === 'string' &&
            GOOGLE_MAP_LINK_PATTERN.test(href);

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
        p: ({ children }) => <p className="whitespace-pre-wrap">{children}</p>,
      }}
    >
      {normalizeMapLinks(content)}
    </ReactMarkdown>
  </div>
);

export default function PageChatMessages({
  messages,
  pendingReply,
  pendingReplyLabel,
  pendingReplyTimestamp,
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
        <>
        {messages.map((message) => {
          const isUser = message.role === 'user';
          const { intro, cards } =
            !isUser && message.content ? extractRestaurantCards(message.content) : { intro: '', cards: [] };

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
                    cards.length > 0 ? (
                      <div className="space-y-4">
                        {intro ? <MarkdownContent content={intro} /> : null}

                        <div className="grid gap-4">
                          {cards.map((card) => (
                            <article
                              key={card.id}
                              className="overflow-hidden rounded-[28px] border border-white/70 bg-[#fcf6ee] text-[#4e342e] shadow-[0_18px_45px_rgba(93,64,55,0.12)]"
                            >
                              <div className="relative h-64 overflow-hidden">
                                <img
                                  src={card.heroImage}
                                  alt={`${card.title} background`}
                                  className="h-full w-full object-cover"
                                />
                                <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(255,255,255,0.10)_0%,rgba(255,255,255,0.22)_52%,rgba(252,246,238,0.92)_100%)]" />

                                <div className="absolute inset-x-0 bottom-0 p-5">
                                  <h3 className="text-3xl font-semibold tracking-tight text-[#4e342e]">
                                    {card.dish || card.title}
                                  </h3>

                                  {card.reason ? (
                                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#6d4c41]">
                                      {card.reason}
                                    </p>
                                  ) : null}

                                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-[#6d4c41]">
                                    {card.price ? (
                                      <span className="rounded-full border border-[#d7c4b6] bg-white/80 px-3 py-1.5 backdrop-blur-sm">
                                        {card.price}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-4 border-t border-[#eaded2] bg-[#fcf6ee] p-5">
                                {card.body ? (
                                  <div className="prose prose-sm max-w-none prose-p:my-0 prose-li:my-1 prose-strong:text-[#4e342e] prose-li:text-[#6d4c41] prose-p:text-[#6d4c41]">
                                    <MarkdownContent content={card.body} />
                                  </div>
                                ) : null}

                                <div className="flex flex-wrap items-center gap-3">
                                  {card.mapHref ? (
                                    <a
                                      href={card.mapHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center rounded-full border border-[#d7c4b6] bg-white px-4 py-2 text-xs font-semibold text-[#8d6e63] transition-colors hover:bg-[#f7efe6]"
                                    >
                                      {card.mapLabel}
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            </article>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <MarkdownContent content={message.content} />
                    )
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
        })}

        {pendingReply ? (
          <div className="animate-in fade-in slide-in-from-bottom-2 flex gap-4 duration-300">
            <div className="mt-4 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-lg shadow-sm">
              🍜
            </div>

            <div className="max-w-[70%] space-y-1">
              <p className="px-2 text-[10px] text-gray-500">
                {formatChatDateTime(pendingReplyTimestamp)}
              </p>

              <div className="rounded-2xl rounded-tl-none border border-white/60 bg-white/80 p-4 text-sm leading-relaxed text-gray-700 shadow-sm backdrop-blur-sm">
                <div className="flex items-center gap-2 text-gray-400">
                  <Loader2 size={16} className="animate-spin" />
                  <span>{pendingReplyLabel}</span>
                </div>
              </div>
            </div>
          </div>
        ) : null}
        </>
      )}
    </div>
  );
}
