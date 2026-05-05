/**
 * File responsibility: Render the empty Chat welcome state and starter suggestions.
 */
import { CHAT_EMPTY_STATE_SUGGESTIONS } from '../../../constants/chat.js';

export default function ChatWelcomeState({ welcomeMessage, onSuggestionClick }) {
  return (
    <div className="animate-in fade-in mt-10 flex h-full flex-col items-center justify-center text-center opacity-80 duration-500 md:mt-0">
      <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-white/60 bg-white/50 text-3xl text-orange-500 shadow-sm md:h-20 md:w-20 md:text-4xl">
        👋
      </div>
      <h2 className="font-faster-one mb-3 text-2xl text-[#4e342e] md:text-3xl">Hi, I’m Forkcast</h2>
      <p className="max-w-xl px-4 text-xs leading-relaxed text-stone-500 md:text-sm">{welcomeMessage}</p>
      <p className="mt-3 max-w-xl px-4 text-xs leading-relaxed text-stone-500 md:text-sm">
        Ask for a dish, a drink, or a combo. You can also mention your total budget, like rice and lemon tea under $20.
      </p>
      <div className="mt-6 flex max-w-2xl flex-wrap items-center justify-center gap-2 px-2 md:gap-3">
        {CHAT_EMPTY_STATE_SUGGESTIONS.map((suggestion) => (
          <button
            key={suggestion}
            type="button"
            onClick={() => onSuggestionClick?.(suggestion)}
            className="rounded-full border border-orange-200 bg-white/70 px-3 py-1.5 text-xs font-medium text-[#7a4b36] transition hover:border-orange-300 hover:bg-orange-50 md:px-4 md:py-2 md:text-sm"
          >
            {suggestion}
          </button>
        ))}
      </div>
    </div>
  );
}
