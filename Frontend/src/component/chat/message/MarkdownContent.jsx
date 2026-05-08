/**
 * File responsibility: Render markdown inside chat bubbles with safe link styling.
 */
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { GOOGLE_MAP_LINK_PATTERN, normalizeMapLinks } from '../../../features/chat/utils/mapLinkFormatter.js';

export default function MarkdownContent({ content }) {
  return (
    <div className="prose prose-sm max-w-none text-inherit prose-p:my-0 prose-li:my-1 prose-strong:text-inherit prose-a:no-underline">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ href, children }) => {
            const isGoogleMapLink = typeof href === 'string' && GOOGLE_MAP_LINK_PATTERN.test(href);

            if (!href) return <span>{children}</span>;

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
              <a href={href} target="_blank" rel="noopener noreferrer" className="text-orange-700 underline underline-offset-2">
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
}
