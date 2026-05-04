/**
 * File responsibility: Orchestrate chat message list rendering and favorite save interactions.
 */
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_WELCOME_MESSAGE } from '../../constants/chat.js';
import { useToast } from '../../hooks/useToast.js';
import { addFavoriteByMenuId } from '../../services/favoriteApi.js';
import { isLoggedIn } from '../../utils/auth.js';
import ChatMessageRow from './message/ChatMessageRow.jsx';
import ChatPendingReply from './message/ChatPendingReply.jsx';
import ChatWelcomeState from './message/ChatWelcomeState.jsx';

export default function PageChatMessages({
  messages,
  onSuggestionClick,
  pendingReply,
  pendingReplyLabel,
  pendingReplyTimestamp,
  scrollRef,
  welcomeMessage = DEFAULT_WELCOME_MESSAGE,
}) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [savingFavoriteIds, setSavingFavoriteIds] = useState([]);

  const handleSaveFavorite = async (card) => {
    if (!isLoggedIn()) {
      navigate('/login');
      return;
    }

    const menuId = card.id;
    const menuName = card.title || card.dish || '';
    const restaurantName = card.restaurants?.[0]?.name || '';

    if (!menuId && !menuName) {
      showToast('This card does not have enough data to save.', 'error');
      return;
    }

    const savingKey = menuId || menuName;

    try {
      setSavingFavoriteIds((current) => [...current, savingKey]);
      await addFavoriteByMenuId({ menuId, menuName, restaurantName });
      showToast('Added to favorites.', 'success');
    } catch (error) {
      console.error('Failed to save favorite:', error);
      showToast(error.message || 'Failed to save favorite.', 'error');
    } finally {
      setSavingFavoriteIds((current) => current.filter((id) => id !== savingKey));
    }
  };

  return (
    <div
      ref={scrollRef}
      role="log"
      aria-live="polite"
      aria-relevant="additions text"
      aria-label="Chat messages"
      className="custom-scrollbar flex-1 space-y-4 overflow-y-auto p-4 scroll-smooth md:space-y-6 md:p-8"
    >
      {messages.length === 0 ? (
        <ChatWelcomeState welcomeMessage={welcomeMessage} onSuggestionClick={onSuggestionClick} />
      ) : (
        <>
          {messages.map((message) => (
            <ChatMessageRow key={message.id} message={message} savingFavoriteIds={savingFavoriteIds} onSaveFavorite={handleSaveFavorite} />
          ))}

          {pendingReply ? (
            <ChatPendingReply pendingReplyLabel={pendingReplyLabel} pendingReplyTimestamp={pendingReplyTimestamp} />
          ) : null}
        </>
      )}
    </div>
  );
}
