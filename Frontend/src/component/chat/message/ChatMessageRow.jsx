/**
 * File responsibility: Render one chat message row without parsing business logic.
 */
import { Loader2 } from 'lucide-react';
import { formatChatDateTime } from '../../../utils/date.js';
import { parseAssistantMessage } from '../../../features/chat/utils/chatMessageParser.js';
import ChatFoodImage from './ChatFoodImage.jsx';
import ChatRecommendationList from './ChatRecommendationList.jsx';
import MarkdownContent from './MarkdownContent.jsx';
import { useAuth } from '../../../hooks/useAuth.js';
import { getUserAvatarUrl } from '../../../features/auth/utils/avatar.js';

export default function ChatMessageRow({ message, favoriteLookup, savingFavoriteIds, onFavoriteToggle }) {
  const isUser = message.role === 'user';
  const { user } = useAuth();
  const userAvatarUrl = getUserAvatarUrl(user);
  const assistantViewModel = isUser ? { intro: '', cards: [] } : parseAssistantMessage(message);
  const hasCards = assistantViewModel.cards.length > 0;

  return (
    <div className={`animate-in fade-in slide-in-from-bottom-2 flex gap-2 duration-300 md:gap-4 ${isUser ? 'justify-end' : 'justify-start'}`}>
      {!isUser && (
        <div className="mt-4 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-orange-100 bg-white text-sm shadow-sm md:h-10 md:w-10 md:text-lg">
          🍜
        </div>
      )}

      <div className={`space-y-1 ${isUser ? 'max-w-[85%] text-right md:max-w-[70%]' : hasCards ? 'w-full max-w-full md:max-w-[980px]' : 'max-w-[85%] md:max-w-[min(760px,78vw)]'}`}>
        <p className="px-2 text-[10px] text-gray-500">{formatChatDateTime(message.timestamp)}</p>
        <div className={`rounded-2xl p-3 text-sm leading-relaxed shadow-sm md:p-4 ${isUser ? 'rounded-tr-none bg-[#ffd670] text-[#4e342e]' : hasCards ? 'w-full rounded-tl-none border border-white/60 bg-[#ff9770]/85 text-gray-700 backdrop-blur-sm' : 'rounded-tl-none border border-white/60 bg-[#ff9770]/80 text-gray-700 backdrop-blur-sm'}`}>
          {message.content || hasCards ? (
            hasCards ? (
              <div className="space-y-4">
                {assistantViewModel.intro ? <MarkdownContent content={assistantViewModel.intro} /> : null}
                <ChatRecommendationList
                  cards={assistantViewModel.cards}
                  favoriteLookup={favoriteLookup}
                  savingFavoriteIds={savingFavoriteIds}
                  onFavoriteToggle={onFavoriteToggle}
                />
              </div>
            ) : message.content ? (
              <MarkdownContent content={message.content} />
            ) : null
          ) : (
            <div className="flex items-center gap-2 text-gray-400">
              <Loader2 size={16} className="animate-spin" />
              <span>Thinking...</span>
            </div>
          )}

          <ChatFoodImage image={message.image} recommendation={message.recommendation} />
        </div>
      </div>

      {isUser && (
        <img
          src={userAvatarUrl}
          className="mt-4 h-8 w-8 shrink-0 rounded-full border-2 border-white shadow-sm md:h-10 md:w-10"
          alt="Your avatar"
        />
      )}
    </div>
  );
}
