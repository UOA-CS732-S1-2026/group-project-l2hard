import { Image as ImageIcon, Loader2, Mic, Send, Smile } from 'lucide-react';

export default function PageChatComposer({
  activeSessionId,
  inputValue,
  isLoading,
  onChange,
  onSubmit,
}) {
  return (
    <div className="z-10 shrink-0 p-8 pt-2">
      <div className="focus-within:ring-2 flex items-center gap-4 rounded-full border border-white/10 bg-[#a0522d] px-6 py-3 shadow-xl ring-orange-300 transition-all">
        <Mic
          size={20}
          className="cursor-pointer text-white/60 transition-colors hover:text-white"
        />
        <input
          type="text"
          value={inputValue}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onSubmit();
            }
          }}
          disabled={isLoading}
          placeholder={
            activeSessionId
              ? 'Reply with your food, drink, or total budget...'
              : 'Try: salad and lemon tea under $20'
          }
          className="flex-1 border-none bg-transparent text-sm text-white outline-none placeholder:text-white/50 disabled:cursor-not-allowed disabled:opacity-70"
        />
        <div className="flex items-center gap-4 text-white/60">
          <Smile size={20} className="cursor-pointer hover:text-white" />
          <ImageIcon size={20} className="cursor-pointer hover:text-white" />
          <button
            onClick={onSubmit}
            disabled={!inputValue.trim() || isLoading}
            className="rounded-full bg-white/20 p-2 text-white transition-colors hover:bg-white/40 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Send size={18} />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
