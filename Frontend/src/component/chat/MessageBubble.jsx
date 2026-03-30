import { Bot, Loader2, MapPin, User } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { formatTimestamp } from '../../utils/date.js';

export default function MessageBubble({ message, pendingReplyLabel, isPendingForMessage }) {
  return (
    <div className={`flex gap-4 max-w-3xl mx-auto ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 ${
        message.role === 'user' ? 'bg-orange-100 text-orange-600' : 'bg-orange-600 text-white'
      }`}>
        {message.role === 'user' ? <User size={18} /> : <Bot size={18} />}
      </div>

      <div className="flex-1 min-w-0">
        <div className={`flex items-center gap-2 mb-1 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
          <span className="font-semibold text-sm text-gray-700">{message.role === 'user' ? 'You' : 'Forkcast'}</span>
          <span className="text-xs text-gray-400">{formatTimestamp(message.timestamp)}</span>
        </div>

        <div className={`px-5 py-4 rounded-2xl text-sm sm:text-base leading-relaxed ${
          message.role === 'user'
            ? 'bg-orange-50 text-gray-800 rounded-tr-sm'
            : 'bg-gray-50 text-gray-800 border border-gray-100 rounded-tl-sm'
        }`}>
          {message.content ? (
            <div className="prose prose-sm sm:prose-base max-w-none prose-orange">
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  a: ({ node, ...props }) => (
                    <a
                      {...props}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-orange-600 hover:text-orange-800 font-medium no-underline hover:underline bg-orange-50 px-2.5 py-1 rounded-md border border-orange-100 transition-colors"
                    >
                      <MapPin size={14} />
                      {props.children}
                    </a>
                  )
                }}
              >
                {message.content}
              </ReactMarkdown>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 size={16} className="animate-spin" />
              Thinking...
            </div>
          )}
        </div>

        {message.role === 'user' && isPendingForMessage && (
          <div className="mt-2 px-1 text-xs text-gray-500 flex items-center gap-2 justify-end">
            <Loader2 size={12} className="animate-spin text-orange-500" />
            <span>{pendingReplyLabel}</span>
          </div>
        )}
      </div>
    </div>
  );
}
