import { Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatChatDateTime } from '../../utils/date.js';

// Parse helper for markdown-like card fields.
// 用于解析卡片字段的辅助函数。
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

// Extract a single labeled line from one AI card block.
// 从单个 AI 卡片区块中提取带标签的单行字段。
const extractCardField = (section, label) => {
  const escapedLabel = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = section.match(new RegExp(`^${escapedLabel}:\\s*(.+)$`, 'im'));
  return match?.[1]?.trim() ?? '';
};

// Create a stable palette so each dish gets its own illustration mood.
// 生成稳定的配色，让每道菜都有自己的插画氛围。
const createPaletteFromText = (text = '') => {
  let hash = 0;

  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) >>> 0;
  }

  const hue = hash % 360;
  return {
    primary: `hsl(${hue} 78% 58%)`,
    secondary: `hsl(${(hue + 42) % 360} 75% 66%)`,
    accent: `hsl(${(hue + 300) % 360} 82% 84%)`,
    dark: `hsl(${(hue + 10) % 360} 30% 16%)`,
  };
};

// Match the dish title to a themed illustration family.
// 将菜品标题匹配到对应的插画主题。
const detectDishTheme = (dishName = '') => {
  const normalizedDish = dishName.toLowerCase();

  if (/pizza/.test(normalizedDish)) return 'pizza';
  if (/pasta|spaghetti|lasagna/.test(normalizedDish)) return 'pasta';
  if (/salad|veggie|vegetable/.test(normalizedDish)) return 'salad';
  if (/juice|smoothie/.test(normalizedDish)) return 'juice';
  if (/tea|coffee|latte|boba|milk tea/.test(normalizedDish)) return 'drink';
  if (/burger|sandwich/.test(normalizedDish)) return 'burger';
  if (/noodle|ramen|udon|pho/.test(normalizedDish)) return 'noodle';
  if (/rice|bento|curry/.test(normalizedDish)) return 'rice';
  if (/chicken|wings/.test(normalizedDish)) return 'chicken';
  if (/dumpling|dim sim|gyoza/.test(normalizedDish)) return 'dumpling';
  if (/cake|dessert|ice cream|sweet/.test(normalizedDish)) return 'dessert';

  return 'plate';
};

// Draw a theme-specific food scene so the background matches the dish title.
// 绘制与菜品标题对应的食物场景，让背景图和菜名一致。
const buildDishScene = (theme, palette) => {
  switch (theme) {
    case 'pizza':
      return `
        <circle cx="400" cy="255" r="165" fill="#f6d28f" />
        <circle cx="400" cy="255" r="138" fill="#e85d3f" />
        <circle cx="400" cy="255" r="116" fill="#f6ebc5" />
        <g fill="#65a30d">
          <circle cx="350" cy="188" r="16" />
          <circle cx="462" cy="210" r="15" />
          <circle cx="402" cy="275" r="17" />
          <circle cx="334" cy="286" r="14" />
          <circle cx="470" cy="309" r="13" />
        </g>
        <g fill="#c2410c">
          <circle cx="318" cy="227" r="18" />
          <circle cx="448" cy="250" r="18" />
          <circle cx="386" cy="190" r="16" />
          <circle cx="374" cy="326" r="17" />
        </g>
      `;
    case 'pasta':
      return `
        <ellipse cx="400" cy="274" rx="182" ry="74" fill="#f3f4f6" />
        <ellipse cx="400" cy="266" rx="152" ry="55" fill="#f59e0b" opacity="0.95" />
        <path d="M286 254c42-34 76-35 115-8 39 27 67 28 110-5" fill="none" stroke="#fef08a" stroke-width="18" stroke-linecap="round"/>
        <path d="M292 286c38-28 72-28 104-4 39 29 74 29 116-7" fill="none" stroke="#fde68a" stroke-width="16" stroke-linecap="round"/>
        <g fill="#16a34a">
          <ellipse cx="346" cy="226" rx="18" ry="10" />
          <ellipse cx="454" cy="225" rx="18" ry="10" />
          <ellipse cx="397" cy="307" rx="18" ry="10" />
        </g>
      `;
    case 'salad':
      return `
        <ellipse cx="400" cy="292" rx="182" ry="80" fill="#f8fafc" />
        <ellipse cx="400" cy="270" rx="154" ry="62" fill="#4d7c0f" />
        <g>
          <circle cx="332" cy="252" r="24" fill="#86efac" />
          <circle cx="433" cy="226" r="28" fill="#bbf7d0" />
          <circle cx="471" cy="280" r="22" fill="#dcfce7" />
          <circle cx="380" cy="296" r="27" fill="#bef264" />
          <circle cx="312" cy="299" r="19" fill="#4ade80" />
          <circle cx="398" cy="232" r="20" fill="#fca5a5" />
          <circle cx="444" cy="309" r="15" fill="#fbbf24" />
        </g>
      `;
    case 'juice':
    case 'drink':
      return `
        <rect x="310" y="136" width="180" height="220" rx="36" fill="#ffffff" opacity="0.92" />
        <rect x="330" y="170" width="140" height="150" rx="24" fill="#fb923c" opacity="0.96" />
        <rect x="390" y="92" width="16" height="92" rx="8" fill="#fde68a" />
        <path d="M406 96c48-44 88-53 122-30" fill="none" stroke="#fde68a" stroke-width="12" stroke-linecap="round"/>
        <circle cx="354" cy="196" r="18" fill="#fef08a" opacity="0.55" />
        <circle cx="430" cy="230" r="14" fill="#fdba74" opacity="0.55" />
      `;
    case 'burger':
      return `
        <path d="M272 286c0-54 58-102 128-102s128 48 128 102H272z" fill="#f59e0b" />
        <rect x="274" y="286" width="252" height="34" rx="17" fill="#16a34a" />
        <rect x="288" y="314" width="224" height="28" rx="14" fill="#7f1d1d" />
        <rect x="292" y="340" width="216" height="24" rx="12" fill="#fde68a" />
        <rect x="286" y="360" width="228" height="42" rx="18" fill="#d97706" />
        <g fill="#fff7ed">
          <circle cx="340" cy="222" r="5" />
          <circle cx="400" cy="214" r="5" />
          <circle cx="456" cy="228" r="5" />
        </g>
      `;
    case 'noodle':
      return `
        <ellipse cx="400" cy="315" rx="184" ry="66" fill="#b45309" />
        <ellipse cx="400" cy="292" rx="160" ry="54" fill="#fed7aa" />
        <path d="M300 280c44-28 80-28 118 0 38 28 74 28 118-2" fill="none" stroke="#fde68a" stroke-width="16" stroke-linecap="round"/>
        <path d="M292 304c38-24 74-24 110 0 36 24 82 23 126-2" fill="none" stroke="#fef08a" stroke-width="14" stroke-linecap="round"/>
        <rect x="510" y="146" width="10" height="154" rx="5" fill="#78350f" transform="rotate(18 515 223)" />
        <rect x="534" y="142" width="10" height="154" rx="5" fill="#78350f" transform="rotate(16 539 219)" />
      `;
    case 'rice':
      return `
        <ellipse cx="400" cy="315" rx="184" ry="66" fill="#d6d3d1" />
        <ellipse cx="400" cy="290" rx="156" ry="52" fill="#fafaf9" />
        <ellipse cx="338" cy="278" rx="55" ry="36" fill="#f59e0b" />
        <ellipse cx="456" cy="285" rx="72" ry="42" fill="#b91c1c" />
        <ellipse cx="410" cy="248" rx="38" ry="24" fill="#16a34a" />
      `;
    case 'chicken':
      return `
        <ellipse cx="400" cy="300" rx="180" ry="68" fill="#fff7ed" />
        <ellipse cx="362" cy="278" rx="82" ry="58" fill="#fb923c" />
        <ellipse cx="452" cy="286" rx="70" ry="50" fill="#ea580c" />
        <circle cx="502" cy="256" r="18" fill="#e5e7eb" />
        <circle cx="522" cy="244" r="14" fill="#f3f4f6" />
      `;
    case 'dumpling':
      return `
        <ellipse cx="400" cy="306" rx="176" ry="66" fill="#fff7ed" />
        <g fill="#fde68a">
          <path d="M284 312c10-50 58-76 96-52 30 19 38 54 30 90-48 14-110 4-126-38z" />
          <path d="M382 308c8-46 52-72 88-50 29 18 38 50 32 84-43 16-101 8-120-34z" />
        </g>
      `;
    case 'dessert':
      return `
        <rect x="286" y="186" width="228" height="162" rx="22" fill="#f8fafc" />
        <rect x="306" y="212" width="188" height="42" rx="18" fill="#fda4af" />
        <rect x="306" y="258" width="188" height="36" rx="16" fill="#fef3c7" />
        <rect x="306" y="298" width="188" height="36" rx="16" fill="#fda4af" />
        <circle cx="400" cy="176" r="28" fill="#f472b6" />
      `;
    default:
      return `
        <ellipse cx="400" cy="300" rx="186" ry="72" fill="#f5f5f4" />
        <ellipse cx="400" cy="278" rx="152" ry="52" fill="${palette.accent}" opacity="0.85" />
        <circle cx="332" cy="252" r="24" fill="${palette.primary}" opacity="0.75" />
        <circle cx="466" cy="270" r="22" fill="${palette.secondary}" opacity="0.8" />
        <circle cx="400" cy="228" r="18" fill="#ffffff" opacity="0.7" />
      `;
  }
};

// Build a themed SVG hero so the generated background matches the food title.
// 构建主题化 SVG 封面图，让生成背景和菜品标题对应。
const buildDishIllustrationDataUri = (dishName = '', restaurantName = '') => {
  const palette = createPaletteFromText(`${dishName}-${restaurantName}`);
  const theme = detectDishTheme(dishName);
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${palette.primary}" />
          <stop offset="100%" stop-color="${palette.secondary}" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="38%" r="55%">
          <stop offset="0%" stop-color="${palette.accent}" stop-opacity="0.95" />
          <stop offset="100%" stop-color="${palette.accent}" stop-opacity="0" />
        </radialGradient>
      </defs>
      <rect width="800" height="520" rx="42" fill="url(#bg)" />
      <rect width="800" height="520" rx="42" fill="${palette.dark}" opacity="0.18" />
      <circle cx="620" cy="122" r="180" fill="url(#glow)" />
      <circle cx="165" cy="405" r="140" fill="${palette.accent}" opacity="0.22" />
      <circle cx="638" cy="392" r="92" fill="${palette.dark}" opacity="0.18" />
      <g opacity="0.20" fill="#fff7ed">
        <circle cx="98" cy="112" r="16" />
        <circle cx="154" cy="168" r="11" />
        <circle cx="214" cy="120" r="8" />
        <circle cx="716" cy="238" r="14" />
        <circle cx="678" cy="282" r="8" />
      </g>
      ${buildDishScene(theme, palette)}
      <ellipse cx="400" cy="390" rx="170" ry="28" fill="${palette.dark}" opacity="0.10" />
    </svg>
  `;

  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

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
    const dish = extractCardField(section, 'Dish');
    const reason = extractCardField(section, 'Reason');
    const price = extractCardField(section, 'Price');
    const body = lines
      .slice(1)
      .join('\n')
      .replace(/^Dish:\s*.+$/gim, '')
      .replace(/^Reason:\s*.+$/gim, '')
      .replace(/^Price:\s*.+$/gim, '')
      .replace(/^Map:\s*\[[^\]]+\]\((https?:\/\/[^\s)]+)\)\s*$/gim, '')
      .trim();

    return {
      id: `${title}-${index}`,
      title,
      dish,
      reason,
      price,
      body,
      mapHref: mapMatch?.[2] ?? null,
      mapLabel: mapMatch?.[1] ?? title,
      heroImage: buildDishIllustrationDataUri(dish, title),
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
                              className="overflow-hidden rounded-[28px] border border-white/60 bg-[#2a1a17] text-white shadow-[0_18px_45px_rgba(93,64,55,0.18)]"
                            >
                              <div className="relative h-64 overflow-hidden">
                                <img
                                  src={card.heroImage}
                                  alt={`${card.dish || card.title} illustration`}
                                  className="h-full w-full object-cover"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/35 to-transparent" />

                                <div className="absolute inset-x-0 bottom-0 p-5">
                                  <h3 className="text-3xl font-semibold tracking-tight text-white drop-shadow">
                                    {card.title}
                                  </h3>

                                  {card.reason ? (
                                    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/82">
                                      {card.reason}
                                    </p>
                                  ) : null}

                                  <div className="mt-4 flex flex-wrap gap-2 text-xs font-medium text-white/90">
                                    {card.dish ? (
                                      <span className="rounded-full border border-white/18 bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                                        {card.dish}
                                      </span>
                                    ) : null}
                                    {card.price ? (
                                      <span className="rounded-full border border-white/18 bg-white/12 px-3 py-1.5 backdrop-blur-sm">
                                        {card.price}
                                      </span>
                                    ) : null}
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-4 bg-[#221513] p-5">
                                {card.body ? (
                                  <div className="prose prose-sm max-w-none prose-p:my-0 prose-li:my-1 prose-strong:text-white prose-li:text-white/82 prose-p:text-white/82">
                                    <MarkdownContent content={card.body} />
                                  </div>
                                ) : null}

                                <div className="flex flex-wrap items-center gap-3">
                                  {card.mapHref ? (
                                    <a
                                      href={card.mapHref}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex items-center rounded-full border border-orange-200/40 bg-orange-50/10 px-4 py-2 text-xs font-semibold text-orange-100 transition-colors hover:bg-orange-50/20"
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
                {formatChatDateTime(Date.now())}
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
