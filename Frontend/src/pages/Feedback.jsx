import { useMemo, useState } from 'react';
import { CheckCircle2, Lightbulb, MessageSquareHeart, Send, SlidersHorizontal, Sparkles, Star } from 'lucide-react';
import AppShell from '../component/layout/AppShell.jsx';
import ActionButton from '../component/ui/ActionButton.jsx';
import { submitFeedback } from '../services/feedbackApi.js';

const feedbackTypes = [
  { id: 'recommendation', label: 'Recommendations', icon: Sparkles, glow: 'text-orange-600 drop-shadow-[0_0_10px_rgba(249,115,22,0.55)]' },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal, glow: 'text-amber-500 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]' },
  { id: 'idea', label: 'New Idea', icon: Lightbulb, glow: 'text-yellow-500 drop-shadow-[0_0_12px_rgba(234,179,8,0.65)]' },
];

const quickIdeas = ['Too expensive', 'Too far away', 'Wrong food type', 'Show more like this', 'More vegetarian filters', 'Save meal combos'];

const recommendationSignals = [
  'The first recommendation was useful',
  'The options did not match my craving',
  'The price filter felt wrong',
  'The walking distance felt wrong',
];

export default function Feedback() {
  const [rating, setRating] = useState(4);
  const [type, setType] = useState('recommendation');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  const selectedLabel = useMemo(
    () => feedbackTypes.find((item) => item.id === type)?.label || 'Feedback',
    [type]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!message.trim()) {
      setError('Please write a short feedback message.');
      return;
    }

    try {
      setStatus('loading');
      setError('');
      await submitFeedback({ type, rating, message: message.trim(), page: 'feedback' });
      setStatus('success');
      setMessage('');
    } catch (submitError) {
      setStatus('error');
      setError(submitError.message || 'Failed to submit feedback.');
    }
  };

  const addQuickIdea = (idea) => {
    setMessage((current) => (current ? `${current}\n${idea}` : idea));
    setStatus('idle');
    setError('');
  };

  return (
    <AppShell width="content" className="dashboard-cause-type pb-16">
      <div className="mx-auto max-w-6xl">
        <header className="mb-6 overflow-hidden rounded-[28px] border border-[#eadfce] bg-[#fff8ed] p-6 shadow-[0_14px_38px_rgba(93,64,55,0.07)] md:p-8">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-end xl:justify-between">
            <div className="max-w-3xl">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.28em] text-orange-600">Help Forkcast Learn</p>
              <h1 className="font-brand text-4xl font-black text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">Feedback</h1>
              <p className="mt-4 max-w-2xl text-base font-semibold leading-7 text-stone-500 md:text-lg">
                Tell us what felt useful, confusing, or missing. We use your notes to make campus meal picks clearer and more practical.
              </p>
            </div>

            <div className="grid w-full grid-cols-2 gap-2 rounded-2xl border border-[#eadfce] bg-[#f7efe3] p-2 sm:max-w-md xl:w-auto xl:min-w-52 xl:max-w-none">
              <div className="rounded-xl bg-[#fffdf8] px-3 py-3 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-stone-400">Focus</p>
                <p className="mt-1 whitespace-normal text-sm font-black leading-tight text-stone-800">{selectedLabel}</p>
              </div>
              <div className="rounded-xl border border-orange-200 bg-orange-50 px-3 py-3 shadow-sm">
                <p className="text-[10px] font-black uppercase tracking-[0.18em] text-orange-600">Rating</p>
                <p className="mt-1 text-sm font-black text-stone-900">{rating}/5</p>
              </div>
            </div>
          </div>
        </header>

        <div className="grid gap-5 lg:grid-cols-[0.72fr_1.28fr]">
          <aside className="rounded-[28px] border border-[#eadfce] bg-[#fff8ed] p-5 shadow-[0_12px_32px_rgba(93,64,55,0.06)] md:p-6">
            <div className="mb-5 flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-orange-100 bg-orange-50 text-orange-600 shadow-sm">
                <MessageSquareHeart size={24} />
              </div>
              <div>
                <h2 className="text-2xl font-black leading-tight text-stone-900">What should improve next?</h2>
                <p className="mt-2 text-sm font-semibold leading-6 text-stone-500">
                  Tap a tag or write your own note. Short and specific is perfect.
                </p>
              </div>
            </div>

            <div className="h-px bg-[#eadfce]" />

            <div className="mt-5">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.18em] text-stone-500">Quick tags</p>
              <div className="grid gap-2">
                {quickIdeas.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => addQuickIdea(idea)}
                    className="group flex items-center justify-between rounded-2xl border border-[#eadfce] bg-[#fffdf8] px-4 py-3 text-left text-sm font-black text-stone-700 transition duration-200 hover:-translate-y-0.5 hover:border-orange-500 hover:bg-[#fff0dc] hover:text-orange-800 hover:shadow-[0_10px_24px_rgba(249,115,22,0.16)]"
                  >
                    <span>{idea}</span>
                    <span className="h-2 w-2 rounded-full bg-stone-300 transition duration-200 group-hover:h-3 group-hover:w-3 group-hover:bg-orange-500 group-hover:shadow-[0_0_12px_rgba(249,115,22,0.75)]" />
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <form onSubmit={handleSubmit} className="rounded-[28px] border border-[#eadfce] bg-[#fff8ed] p-5 shadow-[0_12px_32px_rgba(93,64,55,0.06)] md:p-6">
            <div className="mb-6 rounded-3xl border border-[#eadfce] bg-[#f7efe3] p-4">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-stone-500">Overall Rating</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {[1, 2, 3, 4, 5].map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition ${
                      value <= rating
                        ? 'border-orange-300 bg-orange-600 text-white shadow-md shadow-orange-600/20'
                        : 'border-[#eadfce] bg-[#fffdf8] text-stone-300 hover:border-stone-300 hover:text-stone-500'
                    }`}
                    aria-label={`${value} star rating`}
                  >
                    <Star size={22} fill={value <= rating ? 'currentColor' : 'none'} />
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-6 grid grid-cols-[repeat(auto-fit,minmax(min(100%,180px),1fr))] gap-3">
              {feedbackTypes.map((item) => {
                const Icon = item.icon;
                const active = type === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setType(item.id)}
                    className={`min-w-0 rounded-3xl border p-3 text-left transition md:px-3 md:py-4 lg:p-4 ${
                      active
                        ? 'border-orange-300 bg-orange-50 text-stone-900 shadow-md shadow-orange-600/10'
                        : 'border-[#eadfce] bg-[#fffdf8] text-stone-600 hover:border-orange-300 hover:bg-orange-50'
                    }`}
                  >
                    <Icon
                      size={23}
                      className={`transition duration-300 ${active ? item.glow : 'text-stone-400'}`}
                      fill={active && item.id === 'idea' ? 'currentColor' : 'none'}
                    />
                    <span
                      className="mt-3 block min-w-0 whitespace-nowrap text-sm font-black leading-tight"
                      style={{ fontFamily: 'var(--font-body)' }}
                    >
                      {item.label}
                    </span>
                  </button>
                );
              })}
            </div>

            {type === 'recommendation' ? (
              <div className="mb-6 rounded-3xl border border-[#eadfce] bg-[#f7efe3] p-4">
                <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-stone-500">Recommendation signal</p>
                <div className="flex flex-wrap gap-2">
                  {recommendationSignals.map((signal) => (
                    <button
                      key={signal}
                      type="button"
                      onClick={() => addQuickIdea(signal)}
                      className="rounded-full border border-[#eadfce] bg-[#fffdf8] px-3 py-2 text-xs font-black text-stone-600 transition hover:border-orange-300 hover:bg-orange-50 hover:text-orange-700"
                    >
                      {signal}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <label className="block">
              <span className="mb-3 block text-xs font-black uppercase tracking-[0.2em] text-stone-500">Your Message</span>
              <textarea
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setStatus('idle');
                }}
                rows={7}
                placeholder={`Tell us about ${selectedLabel.toLowerCase()}...`}
                className="w-full resize-none rounded-3xl border border-[#eadfce] bg-[#fffdf8] p-4 text-sm font-semibold leading-6 text-stone-800 outline-none transition placeholder:text-stone-400 focus:border-orange-400 focus:bg-white focus:ring-4 focus:ring-orange-100"
              />
            </label>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              {status === 'success' ? (
                <p className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-black text-emerald-700">
                  <CheckCircle2 size={17} /> Feedback submitted.
                </p>
              ) : (
                <p className={`text-sm font-semibold ${error ? 'text-red-600' : 'text-stone-500'}`}>{error || `Current focus: ${selectedLabel}`}</p>
              )}

              <ActionButton type="submit" disabled={status === 'loading'}>
                <Send size={17} /> {status === 'loading' ? 'Sending...' : 'Send Feedback'}
              </ActionButton>
            </div>
          </form>
        </div>
      </div>
    </AppShell>
  );
}
