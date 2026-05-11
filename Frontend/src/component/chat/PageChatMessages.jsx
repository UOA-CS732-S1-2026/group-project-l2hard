/**
 * File responsibility: Orchestrate chat message list rendering and favorite save interactions.
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { DEFAULT_WELCOME_MESSAGE } from '../../constants/chat.js';
import { useToast } from '../../hooks/useToast.js';
import { addFavoriteByMenuId, getFavorites, removeFavoriteByMenuId } from '../../services/favoriteApi.js';
import { isLoggedIn } from '../../utils/auth.js';
import {
  buildFavoriteLookup,
  buildFavoriteNameKey,
  isOfferFavorited,
} from '../../features/favorites/favoriteKeys.js';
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
  const [favoriteLookup, setFavoriteLookup] = useState(() => buildFavoriteLookup([]));
  const [savingFavoriteIds, setSavingFavoriteIds] = useState([]);

  useEffect(() => {
    let active = true;

    const loadSavedMenuIds = async () => {
      if (!isLoggedIn()) {
        if (active) setFavoriteLookup(buildFavoriteLookup([]));
        return;
      }

      try {
        const result = await getFavorites();
        if (active) setFavoriteLookup(buildFavoriteLookup(Array.isArray(result?.data) ? result.data : []));
      } catch (error) {
        console.error('Failed to load chat favorites:', error);
        if (active) setFavoriteLookup(buildFavoriteLookup([]));
      }
    };

    loadSavedMenuIds();

    return () => {
      active = false;
    };
  }, []);

  const handleFavoriteToggle = async (card) => {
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

    const menuIdText = menuId ? String(menuId) : '';
    const savingKey = String(menuId || menuName);
    const favoriteNameKey = buildFavoriteNameKey({ menuName, restaurantName });
    const alreadySaved = isOfferFavorited(
      { menuId, name: menuName, restaurantName },
      favoriteLookup
    );

    try {
      setSavingFavoriteIds((current) => [...current, savingKey]);

      if (alreadySaved && menuId) {
        await removeFavoriteByMenuId(menuId);
        setFavoriteLookup((current) => ({
          menuIds: new Set([...current.menuIds].filter((id) => id !== menuIdText)),
          nameKeys: new Set([...current.nameKeys].filter((key) => key !== favoriteNameKey)),
        }));
        showToast('Removed from favorites.', 'success');
        return;
      }

      await addFavoriteByMenuId({ menuId, menuName, restaurantName });
      setFavoriteLookup((current) => ({
        menuIds: new Set(menuIdText ? [...current.menuIds, menuIdText] : [...current.menuIds]),
        nameKeys: new Set(favoriteNameKey ? [...current.nameKeys, favoriteNameKey] : [...current.nameKeys]),
      }));
      showToast('Added to favorites.', 'success');
    } catch (error) {
      const message = error.message || 'Failed to update favorite.';
      if (/already/i.test(message) && menuIdText) {
        setFavoriteLookup((current) => ({
          menuIds: new Set([...current.menuIds, menuIdText]),
          nameKeys: new Set(favoriteNameKey ? [...current.nameKeys, favoriteNameKey] : [...current.nameKeys]),
        }));
        showToast('Already saved in favorites.', 'success');
      } else {
        console.error('Failed to update chat favorite:', error);
        showToast(message, 'error');
      }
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
            <ChatMessageRow
              key={message.id}
              message={message}
              favoriteLookup={favoriteLookup}
              savingFavoriteIds={savingFavoriteIds}
              onFavoriteToggle={handleFavoriteToggle}
            />
          ))}

          {pendingReply ? (
            <ChatPendingReply
              pendingReply={pendingReply}
              pendingReplyLabel={pendingReplyLabel}
              pendingReplyTimestamp={pendingReplyTimestamp}
            />
          ) : null}
        </>
      )}
    </div>
  );
}
