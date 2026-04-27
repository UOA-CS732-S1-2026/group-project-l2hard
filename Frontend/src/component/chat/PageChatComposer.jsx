import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Loader2, Mic, Send, Smile, X } from 'lucide-react';

const FOOD_EMOJIS = ['😋', '🤤', '🍔', '🍜', '🍚', '🍗', '🧋', '🥤', '🥗', '🔥', '✨'];
const MAX_IMAGE_SIZE_BYTES = 3 * 1024 * 1024;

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
  const [attachments, setAttachments] = useState([]);
  const [isEmojiOpen, setIsEmojiOpen] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [composerError, setComposerError] = useState('');
  const recognitionRef = useRef(null);
  const fileInputRef = useRef(null);
  const emojiPanelRef = useRef(null);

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
    recognitionRef.current?.stop?.();
  }, []);

  const hasMessageContent = inputValue.trim() || attachments.length > 0;

  const handleSubmit = async () => {
    if (!hasMessageContent || isLoading) return;

    const currentAttachments = attachments;
    setAttachments([]);
    setIsEmojiOpen(false);
    setComposerError('');

    try {
      await onSubmit({ attachments: currentAttachments });
    } catch (error) {
      setAttachments(currentAttachments);
      setComposerError(error.message || 'Failed to send message.');
    }
  };

  const handleEmojiClick = (emoji) => {
    onChange(`${inputValue}${emoji}`);
    setIsEmojiOpen(false);
  };

  const handleImageChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setComposerError('Please choose an image file.');
      return;
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      setComposerError('Image is too large. Please choose an image under 3 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachments([
        {
          id: `${Date.now()}-${file.name}`,
          type: 'image',
          name: file.name,
          mimeType: file.type,
          dataUrl: reader.result,
        },
      ]);
      setComposerError('');
    };
    reader.onerror = () => setComposerError('Could not read this image.');
    reader.readAsDataURL(file);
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

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-NZ';
    recognition.interimResults = true;
    recognition.continuous = false;

    recognition.onstart = () => {
      setIsListening(true);
      setComposerError('');
    };

    recognition.onresult = (event) => {
      const transcript = Array.from(event.results)
        .map((result) => result[0]?.transcript || '')
        .join(' ')
        .trim();

      if (transcript) {
        const prefix = inputValue.trim() ? `${inputValue.trim()} ` : '';
        onChange(`${prefix}${transcript}`);
      }
    };

    recognition.onerror = (event) => {
      setComposerError(event.error ? `Speech recognition error: ${event.error}` : 'Speech recognition failed.');
      setIsListening(false);
    };

    recognition.onend = () => setIsListening(false);
    recognitionRef.current = recognition;
    recognition.start();
  };

  return (
    <div className="z-10 shrink-0 p-4 pt-2 md:p-8 md:pt-2">
      <div className="relative">
        {attachments.length > 0 && (
          <div className="mb-2 flex justify-start">
            {attachments.map((attachment) => (
              <div
                key={attachment.id}
                className="relative h-20 w-20 overflow-hidden rounded-2xl border border-white/70 bg-white shadow-md"
              >
                <img
                  src={attachment.dataUrl}
                  alt={attachment.name || 'Uploaded preview'}
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setAttachments((current) => current.filter((item) => item.id !== attachment.id))}
                  className="absolute right-1 top-1 rounded-full bg-black/50 p-1 text-white transition hover:bg-black/70"
                  aria-label="Remove image"
                >
                  <X size={12} />
                </button>
              </div>
            ))}
          </div>
        )}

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
            type="text"
            value={inputValue}
            onChange={(event) => onChange(event.target.value)}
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
                  ? 'Reply with your food, drink, or total budget...'
                  : 'Try: salad and lemon tea under $20'
            }
            className="flex-1 min-w-0 text-ellipsis border-none bg-transparent text-sm text-white outline-none placeholder:text-white/50 disabled:cursor-not-allowed disabled:opacity-70"
          />

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleImageChange}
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
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
              className="hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
              aria-label="Upload image"
            >
              <ImageIcon size={20} />
            </button>
            <button
              type="button"
              onClick={handleSubmit}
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
          <p className="mt-2 px-3 text-xs font-medium text-orange-700">{composerError}</p>
        ) : null}
      </div>
    </div>
  );
}
