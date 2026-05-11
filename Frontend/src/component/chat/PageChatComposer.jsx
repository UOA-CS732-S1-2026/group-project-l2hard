import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, Send, Smile } from 'lucide-react';

const FOOD_EMOJIS = ['😋', '🤤', '🍔', '🍜', '🍚', '🍗', '🧋', '🥤', '🔥', '✨'];
const VOICE_AUTO_SUBMIT_DELAY_MS = 3000;

const getSpeechRecognition = () => {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
};

export default function PageChatComposer({
  activeSessionId,
  inputValue,
  isLoading,
  onChange,
  onSubmit,
}) {
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [composerError, setComposerError] = useState('');
  const recognitionRef = useRef(null);
  const emojiPanelRef = useRef(null);
  const voiceSubmitTimerRef = useRef(null);
  const voiceBaseInputRef = useRef('');
  const pendingVoiceTextRef = useRef('');
  const latestSubmitRef = useRef(onSubmit);
  const latestLoadingRef = useRef(isLoading);

  useEffect(() => {
    latestSubmitRef.current = onSubmit;
  }, [onSubmit]);

  useEffect(() => {
    latestLoadingRef.current = isLoading;
  }, [isLoading]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPanelRef.current && !emojiPanelRef.current.contains(event.target)) {
        setIsEmojiOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => () => {
    if (recognitionRef.current) {
      recognitionRef.current.onend = null;
      recognitionRef.current.onerror = null;
      recognitionRef.current.onresult = null;
      recognitionRef.current.stop?.();
    }

    if (voiceSubmitTimerRef.current) {
      clearTimeout(voiceSubmitTimerRef.current);
    }
  }, []);

  const hasMessageContent = inputValue.trim();

  const clearVoiceSubmitTimer = () => {
    if (!voiceSubmitTimerRef.current) return;

    clearTimeout(voiceSubmitTimerRef.current);
    voiceSubmitTimerRef.current = null;
  };

  const handleSubmit = async (messageOverride) => {
    const messageText = String(messageOverride ?? inputValue).trim();
    if (!messageText || latestLoadingRef.current) return;

    clearVoiceSubmitTimer();
    pendingVoiceTextRef.current = '';
    setIsEmojiOpen(false);
    setComposerError('');

    try {
      await latestSubmitRef.current(messageText);
    } catch (error) {
      setComposerError(error.message || 'Failed to send message.');
    }
  };

  const scheduleVoiceSubmit = (draftText) => {
    const messageText = String(draftText ?? '').trim();
    if (!messageText || latestLoadingRef.current) return;

    clearVoiceSubmitTimer();
    voiceSubmitTimerRef.current = setTimeout(() => {
      voiceSubmitTimerRef.current = null;
      handleSubmit(messageText);
    }, VOICE_AUTO_SUBMIT_DELAY_MS);
  };

  const handleEmojiClick = (emoji) => {
    clearVoiceSubmitTimer();
    pendingVoiceTextRef.current = '';
    onChange(`${inputValue}${emoji}`);
    setIsEmojiOpen(false);
  };

  const handleInputChange = (event) => {
    clearVoiceSubmitTimer();
    pendingVoiceTextRef.current = '';
    onChange(event.target.value);
  };

  const toggleListening = () => {
    const SpeechRecognition = getSpeechRecognition();

    if (!SpeechRecognition) {
      setComposerError('Speech recognition is not supported in this browser. Chrome works best.');
      return;
    }

    if (isListening) {
      recognitionRef.current?.stop?.();
      setIsListening(false);
      return;
    }

    clearVoiceSubmitTimer();
    pendingVoiceTextRef.current = '';
    voiceBaseInputRef.current = inputValue.trim();

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-NZ';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
      setComposerError('');
    };

    recognition.onresult = (event) => {
      const results = Array.from(event.results);
      const transcript = results
        .map((result) => result[0]?.transcript || '')
        .join(' ')
        .trim();

      if (transcript) {
        const prefix = voiceBaseInputRef.current ? `${voiceBaseInputRef.current} ` : '';
        const nextText = `${prefix}${transcript}`.replace(/\s+/g, ' ').trim();

        pendingVoiceTextRef.current = nextText;
        onChange(nextText);

        if (results.some((result) => result.isFinal)) {
          scheduleVoiceSubmit(nextText);
        }
      }
    };

    recognition.onerror = (event) => {
      clearVoiceSubmitTimer();
      pendingVoiceTextRef.current = '';
      setComposerError(event.error ? `Speech recognition error: ${event.error}` : 'Speech recognition failed.');
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);

      if (pendingVoiceTextRef.current && !voiceSubmitTimerRef.current) {
        scheduleVoiceSubmit(pendingVoiceTextRef.current);
      }
    };
    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div className="z-10 shrink-0 p-4 pt-2 md:p-8 md:pt-2">
      <div className="relative">
        {isEmojiOpen && (
          <div
            ref={emojiPanelRef}
            className="absolute bottom-[calc(100%+10px)] right-12 z-20 grid grid-cols-6 gap-1 rounded-2xl border border-orange-100 bg-white/95 p-2 shadow-xl backdrop-blur-xl"
          >
            {FOOD_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => handleEmojiClick(emoji)}
                className="flex h-8 w-8 items-center justify-center rounded-xl text-lg transition hover:bg-orange-50"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div className="focus-within:ring-2 flex items-center gap-2 md:gap-4 rounded-full border border-white/10 bg-[#a0522d] px-3 py-2 md:px-6 md:py-3 shadow-xl ring-orange-300 transition-all">
          <button
            type="button"
            onClick={toggleListening}
            disabled={isLoading}
            className={`shrink-0 rounded-full p-1 transition-colors ${
              isListening ? 'bg-white/20 text-white' : 'text-white/60 hover:text-white'
            } disabled:cursor-not-allowed disabled:opacity-50`}
            aria-label={isListening ? 'Stop speech input' : 'Start speech input'}
          >
            <Mic size={20} className={isListening ? 'animate-pulse' : ''} />
          </button>

          <input
            id="chat-input"
            type="text"
            value={inputValue}
            onChange={handleInputChange}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                handleSubmit();
              }
            }}
            disabled={isLoading}
            placeholder={
              isListening
                ? 'Listening...'
                : activeSessionId
                  ? 'Reply with a food, drink, cuisine, distance, or price cap...'
                  : 'Try: something light near me'
            }
            className="flex-1 min-w-0 text-ellipsis border-none bg-transparent text-sm text-white outline-none placeholder:text-white/50 disabled:cursor-not-allowed disabled:opacity-70"
          />

          <div className="flex shrink-0 items-center gap-2 md:gap-4 text-white/60">
            <button
              type="button"
              onClick={() => setIsEmojiOpen((current) => !current)}
              disabled={isLoading}
              className="hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Open emoji picker"
            >
              <Smile size={20} />
            </button>
            <button
              type="button"
              onClick={() => handleSubmit()}
              disabled={!hasMessageContent || isLoading}
              className="rounded-full bg-white/20 p-2 text-white transition-colors hover:bg-white/40 disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Send message"
            >
              {isLoading ? (
                <Loader2 size={18} className="animate-spin" />
              ) : (
                <Send size={18} />
              )}
            </button>
          </div>
        </div>

        {composerError ? (
          <p role="alert" className="mt-2 px-3 text-xs font-medium text-orange-700">{composerError}</p>
        ) : null}
      </div>
    </div>
  );
}
