import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  MessageSquareHeart,
  Send,
  SlidersHorizontal,
  Sparkles,
  Star,
} from 'lucide-react';
import Navbar from '../component/Navbar';
import { submitFeedback } from '../services/feedbackApi.js';

const feedbackTypes = [
  { id: 'recommendation', label: 'Recommendations', icon: Sparkles },
  { id: 'preferences', label: 'Preferences', icon: SlidersHorizontal },
  { id: 'idea', label: 'New Idea', icon: Lightbulb },
];

const quickIdeas = [
  'More vegetarian filters',
  'Show waiting time',
  'Save meal combos',
  'Compare nearby prices',
];

export default function Feedback() {
  const [rating, setRating] = useState(4);
  const [type, setType] = useState('recommendation');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const selectedLabel = useMemo(
    () => feedbackTypes.find((item) => item.id === type)?.label || 'Feedback',
    [type]
  );

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!message.trim()) {
      setError('Please enter a feedback message.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await submitFeedback({
        type,
        rating,
        message,
        page: 'feedback',
      });
      setSubmitted(true);
    } catch (submitError) {
      setError(submitError.message || 'Failed to submit feedback.');
      setSubmitted(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  const addQuickIdea = (idea) => {
    setMessage((current) => (current ? `${current}\n${idea}` : idea));
    setSubmitted(false);
  };

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-[#fdf5e6] md:flex-row">
      <div className="pointer-events-none absolute inset-0 z-0">
        <img src="/menu-bg.png" className="h-full w-full object-cover opacity-90" alt="background" />
      </div>

      <Navbar />

      <main className="relative z-10 min-h-0 flex-1 overflow-y-auto p-4 sm:p-6 md:p-8">
        <section className="mx-auto max-w-5xl pb-10">
          <div className="mb-6">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.28em] text-orange-600/80">
              Help Forkcast Learn
            </p>
            <h1 className="font-serif text-4xl font-black tracking-tight text-stone-950 drop-shadow-[0_3px_0_rgba(255,255,255,0.8)] md:text-5xl">
              Feedback
            </h1>
            <p className="mt-2 max-w-2xl text-sm font-semibold leading-6 text-stone-600 md:text-base">
              Tell us whether the assistant feels useful, fast, and practical for real campus meals.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.78fr_1.22fr]">
            <aside className="rounded-[1.5rem] border border-orange-100/80 bg-[#fff9ed]/92 p-5 shadow-[0_24px_70px_-35px_rgba(120,80,30,0.45)] backdrop-blur-xl">
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-100 text-orange-700 shadow-inner">
                <MessageSquareHeart size={24} />
              </div>
              <h2 className="text-2xl font-black text-stone-900">What should improve next?</h2>
              <p className="mt-2 text-sm font-semibold leading-6 text-stone-600">
                Short, specific feedback helps the recommendation flow become more useful for students with limited time and budget.
              </p>

              <div className="mt-5 grid gap-2">
                {quickIdeas.map((idea) => (
                  <button
                    key={idea}
                    type="button"
                    onClick={() => addQuickIdea(idea)}
                    className="rounded-2xl border border-white/70 bg-white/65 px-4 py-3 text-left text-sm font-black text-stone-700 shadow-sm transition hover:-translate-y-0.5 hover:bg-white active:scale-95"
                  >
                    {idea}
                  </button>
                ))}
              </div>
            </aside>

            <form
              onSubmit={handleSubmit}
              className="rounded-[1.5rem] border border-orange-100/80 bg-white/82 p-5 shadow-md backdrop-blur-xl md:p-6"
            >
              <div className="mb-5">
                <p className="text-xs font-black uppercase tracking-widest text-orange-600">Overall Rating</p>
                <div className="mt-3 flex gap-2">
                  {[1, 2, 3, 4, 5].map((value) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() => {
                        setRating(value);
                        setSubmitted(false);
                      }}
                      className={`flex h-11 w-11 items-center justify-center rounded-2xl border transition active:scale-95 ${
                        value <= rating
                          ? 'border-amber-200 bg-amber-50 text-amber-500 shadow-sm'
                          : 'border-stone-100 bg-white/70 text-stone-300 hover:bg-stone-50'
                      }`}
                      aria-label={`${value} star rating`}
                    >
                      <Star size={22} fill={value <= rating ? 'currentColor' : 'none'} />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-5">
                <p className="mb-3 text-xs font-black uppercase tracking-widest text-orange-600">
                  Feedback Area
                </p>
                <div className="grid gap-3 sm:grid-cols-3">
                  {feedbackTypes.map((item) => {
                    const Icon = item.icon;
                    const active = type === item.id;

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setType(item.id);
                          setSubmitted(false);
                        }}
                        className={`rounded-2xl border p-4 text-left transition active:scale-95 ${
                          active
                            ? 'border-orange-200 bg-orange-50 text-orange-800 shadow-sm'
                            : 'border-stone-100 bg-white/70 text-stone-500 hover:bg-white'
                        }`}
                      >
                        <Icon size={20} />
                        <span className="mt-3 block text-sm font-black">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="block">
                <span className="mb-3 block text-xs font-black uppercase tracking-widest text-orange-600">
                  Your Message
                </span>
                <textarea
                  value={message}
                  onChange={(event) => {
                    setMessage(event.target.value);
                    setSubmitted(false);
                  }}
                  rows={7}
                  placeholder={`Tell us about ${selectedLabel.toLowerCase()}...`}
                  className="w-full resize-none rounded-2xl border border-orange-100 bg-[#fff9ed]/75 p-4 text-sm font-semibold leading-6 text-stone-700 outline-none transition placeholder:text-stone-400 focus:border-orange-300 focus:bg-white"
                />
              </label>

              {error ? (
                <p className="mt-4 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-black text-red-600">
                  {error}
                </p>
              ) : null}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                {submitted ? (
                  <p className="inline-flex items-center gap-2 rounded-full border border-lime-200 bg-lime-50 px-4 py-2 text-sm font-black text-lime-700">
                    <CheckCircle2 size={17} />
                    Thanks, your feedback has been submitted.
                  </p>
                ) : (
                  <p className="text-sm font-semibold text-stone-500">
                    Current focus: <span className="font-black text-stone-700">{selectedLabel}</span>
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-600 px-5 py-3 text-sm font-black text-white shadow-md transition hover:-translate-y-0.5 hover:bg-orange-700 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Send size={17} />
                  {isSubmitting ? 'Sending...' : 'Send Feedback'}
                </button>
              </div>
            </form>
          </div>
        </section>
      </main>
    </div>
  );
}
